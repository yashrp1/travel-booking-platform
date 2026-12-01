import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { VerifyPaymentDto } from './dto/verify-payment.dto';

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
  private readonly keySecret = process.env.RAZORPAY_KEY_SECRET || '';
  private readonly processedWebhooks = new Set<string>();

  private isLiveSecretConfigured(secret: string): boolean {
    return (
      Boolean(secret) &&
      !secret.includes('placeholder') &&
      !secret.includes('your_') &&
      secret !== 'test_key_secret' &&
      secret !== 'test_webhook_secret_123'
    );
  }

  verifyPaymentSignature(dto: VerifyPaymentDto): boolean {
    // Allow explicit sandbox mode only when live Razorpay secret is not configured AND not in strict verification
    if (!this.isLiveSecretConfigured(this.keySecret)) {
      if (process.env.NODE_ENV === 'production' && process.env.ALLOW_SANDBOX_PAYMENTS !== 'true') {
        return false;
      }
      return Boolean(dto.razorpayPaymentId && dto.razorpayOrderId);
    }

    const payload = `${dto.razorpayOrderId}|${dto.razorpayPaymentId}`;
    const expectedSignature = crypto
      .createHmac('sha256', this.keySecret)
      .update(payload)
      .digest('hex');

    const a = Buffer.from(expectedSignature);
    const b = Buffer.from(dto.razorpaySignature || '');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }

  async verifyAndConfirmPayment(dto: VerifyPaymentDto) {
    const isValid = this.verifyPaymentSignature(dto);
    if (!isValid) {
      throw new BadRequestException('Cryptographic payment signature mismatch.');
    }

    const booking = await this.prisma.booking.findUnique({
      where: { bookingReference: dto.bookingReference },
      include: { payment: true },
    });

    if (!booking) {
      throw new NotFoundException(`Booking reference ${dto.bookingReference} not found`);
    }

    if (booking.status === 'CANCELLED') {
      throw new BadRequestException('Cannot verify payment for a cancelled booking.');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.booking.update({
        where: { id: booking.id },
        data: { status: 'CONFIRMED' },
      });

      if (booking.payment) {
        await tx.payment.update({
          where: { id: booking.payment.id },
          data: {
            status: 'CAPTURED',
            razorpayOrderId: dto.razorpayOrderId || booking.payment.razorpayOrderId,
            razorpayPaymentId: dto.razorpayPaymentId,
            razorpaySignature: dto.razorpaySignature,
          },
        });
      }
    });

    return {
      success: true,
      bookingReference: booking.bookingReference,
      status: 'CONFIRMED',
      message: 'Payment verified and persisted successfully. Official voucher issued.',
    };
  }

  async handleWebhook(rawBody: string, signature: string) {
    if (!signature) {
      throw new BadRequestException('Missing webhook signature');
    }

    if (this.isLiveSecretConfigured(this.webhookSecret)) {
      const expectedSignature = crypto
        .createHmac('sha256', this.webhookSecret)
        .update(rawBody)
        .digest('hex');

      const a = Buffer.from(expectedSignature);
      const b = Buffer.from(signature);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        throw new BadRequestException('Invalid webhook signature');
      }
    }

    const payload = JSON.parse(rawBody);
    const eventId = payload.event_id || payload.id || `${payload.event}_${Date.now()}`;

    if (this.processedWebhooks.has(eventId)) {
      return { status: 'already_processed', eventId };
    }
    this.processedWebhooks.add(eventId);

    if (payload.event === 'payment.captured') {
      const paymentEntity = payload.payload?.payment?.entity;
      const orderId = paymentEntity?.order_id;
      const paymentId = paymentEntity?.id;
      if (orderId) {
        const payment = await this.prisma.payment.findUnique({
          where: { razorpayOrderId: orderId },
        });
        if (payment) {
          await this.prisma.$transaction([
            this.prisma.payment.update({
              where: { id: payment.id },
              data: {
                status: 'CAPTURED',
                ...(paymentId ? { razorpayPaymentId: paymentId } : {}),
              },
            }),
            this.prisma.booking.update({
              where: { id: payment.bookingId },
              data: { status: 'CONFIRMED' },
            }),
          ]);
        }
      }
    } else if (payload.event === 'payment.failed') {
      const orderId = payload.payload?.payment?.entity?.order_id;
      if (orderId) {
        await this.prisma.payment.updateMany({
          where: { razorpayOrderId: orderId },
          data: { status: 'FAILED' },
        });
      }
    }

    return { status: 'received', eventId };
  }
}
