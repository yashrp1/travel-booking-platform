import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { VerifyCouponDto } from './dto/verify-coupon.dto';

export interface CouponItem {
  id?: string;
  code: string;
  category: 'HOTEL' | 'CAB' | 'BUS' | 'ALL';
  discountType: 'FLAT' | 'PERCENTAGE';
  discountValue: number;
  minOrderValue: number;
  maxDiscount?: number;
  description: string;
  expiryDate: string;
}

@Injectable()
export class CouponsService {
  constructor(private readonly prisma: PrismaService) {}

  private mapDbCoupon(c: any): CouponItem {
    const isPercent = c.discountPercent !== null && c.discountPercent !== undefined && c.discountType === 'PERCENTAGE';
    return {
      id: c.id,
      code: c.code,
      category: (c.category as any) || 'ALL',
      discountType: isPercent || (c.discountPercent && !c.flatDiscount) ? 'PERCENTAGE' : 'FLAT',
      discountValue: isPercent || (c.discountPercent && !c.flatDiscount)
        ? Number(c.discountPercent)
        : Number(c.flatDiscount || 0),
      minOrderValue: Number(c.minBookingValue || 2000),
      maxDiscount: c.maxDiscount ? Number(c.maxDiscount) : undefined,
      description: c.description || `Save with code ${c.code}`,
      expiryDate: c.validTill ? c.validTill.toISOString().split('T')[0] : '2027-12-31',
    };
  }

  async createCoupon(dto: any) {
    const code = String(dto.code || '').trim().toUpperCase();
    if (!code) {
      throw new BadRequestException('Coupon code is required');
    }

    const discountType = dto.discountType === 'PERCENTAGE' ? 'PERCENTAGE' : 'FLAT';
    const discountValue = Number(dto.discountValue ?? dto.discountPercent ?? dto.flatDiscount ?? 500);
    const validTill = dto.expiryDate ? new Date(dto.expiryDate) : new Date(Date.now() + 90 * 86400000);

    const created = await this.prisma.coupon.upsert({
      where: { code },
      update: {
        category: (dto.category || 'ALL').toUpperCase(),
        discountType,
        description: dto.description || '',
        discountPercent: discountType === 'PERCENTAGE' ? discountValue : null,
        flatDiscount: discountType === 'FLAT' ? discountValue : null,
        maxDiscount: dto.maxDiscount ? Number(dto.maxDiscount) : null,
        minBookingValue: Number(dto.minOrderValue ?? dto.minBookingValue ?? 2000),
        validTill,
        isActive: true,
      },
      create: {
        code,
        category: (dto.category || 'ALL').toUpperCase(),
        discountType,
        description: dto.description || '',
        discountPercent: discountType === 'PERCENTAGE' ? discountValue : null,
        flatDiscount: discountType === 'FLAT' ? discountValue : null,
        maxDiscount: dto.maxDiscount ? Number(dto.maxDiscount) : null,
        minBookingValue: Number(dto.minOrderValue ?? dto.minBookingValue ?? 2000),
        validTill,
        isActive: true,
      },
    });

    return this.mapDbCoupon(created);
  }

  async getActiveCoupons(category?: string) {
    try {
      const whereClause: any = {
        isActive: true,
        validTill: { gte: new Date() },
      };

      const rows = await this.prisma.coupon.findMany({
        where: whereClause,
        orderBy: { validTill: 'asc' },
      });

      const mapped = rows.map((c) => this.mapDbCoupon(c));
      if (!category) return mapped;
      const upper = category.toUpperCase();
      return mapped.filter((c) => c.category === 'ALL' || c.category === upper);
    } catch {
      return [];
    }
  }

  async verifyCoupon(dto: VerifyCouponDto) {
    const code = dto.code.trim().toUpperCase();
    const dbCoupon = await this.prisma.coupon.findUnique({ where: { code } });

    if (!dbCoupon || !dbCoupon.isActive || dbCoupon.validTill < new Date()) {
      throw new BadRequestException(`Promo code "${dto.code}" is invalid or expired.`);
    }

    const coupon = this.mapDbCoupon(dbCoupon);
    const reqCat = (dto.category || 'ALL').toUpperCase();

    if (coupon.category !== 'ALL' && coupon.category !== reqCat) {
      throw new BadRequestException(
        `Coupon ${coupon.code} is only valid on ${coupon.category} reservations.`
      );
    }

    if (dto.orderAmount < coupon.minOrderValue) {
      throw new BadRequestException(
        `Minimum booking amount of ₹${coupon.minOrderValue.toLocaleString('en-IN')} required to avail this offer.`
      );
    }

    let discountAmount = 0;
    if (coupon.discountType === 'FLAT') {
      discountAmount = coupon.discountValue;
    } else {
      discountAmount = Math.round((dto.orderAmount * coupon.discountValue) / 100);
      if (coupon.maxDiscount && discountAmount > coupon.maxDiscount) {
        discountAmount = coupon.maxDiscount;
      }
    }

    const finalPayable = Math.max(0, dto.orderAmount - discountAmount);

    return {
      valid: true,
      code: coupon.code,
      discountAmount,
      finalPayable,
      message: `Coupon "${coupon.code}" applied! You saved ₹${discountAmount.toLocaleString('en-IN')}.`,
    };
  }
}
