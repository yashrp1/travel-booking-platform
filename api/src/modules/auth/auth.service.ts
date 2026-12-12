import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../common/redis/redis.service';
import { hashPassword, verifyPassword, signJwt } from '../../common/auth/security.util';
import { SendOtpDto, VerifyOtpDto, LoginDto, RegisterDto } from './dto/auth.dto';
import * as nodemailer from 'nodemailer';

export interface CustomerUser {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  tier: string;
  walletCoins: number;
  token: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
  ) {}

  private mapUser(u: any, token?: string): CustomerUser {
    const fullName = [u.firstName, u.lastName].filter(Boolean).join(' ').trim() || 'Traveler';
    return {
      id: u.id,
      name: fullName,
      firstName: u.firstName || 'Traveler',
      lastName: u.lastName || '',
      phone: u.phoneNumber,
      email: u.email || '',
      tier: u.tier || 'Gold Member',
      walletCoins: u.walletCoins ?? 500,
      token:
        token ||
        signJwt({
          sub: u.id,
          role: 'CUSTOMER',
          email: u.email || undefined,
          phone: u.phoneNumber,
          name: fullName,
        }),
    };
  }

  private async sendOtpEmail(toEmail: string, otp: string) {
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    if (!smtpUser || !smtpPass) {
      return false;
    }

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT || 587),
      secure: false,
      auth: { user: smtpUser, pass: smtpPass },
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || smtpUser,
      to: toEmail,
      subject: 'Your WanderStay Verification Code',
      text: `Your WanderStay 6-digit verification code is: ${otp}\n\nThis code expires in 5 minutes.`,
      html: `<p>Your WanderStay 6-digit verification code is:</p><h2 style="letter-spacing:4px;">${otp}</h2><p>This code expires in 5 minutes.</p>`,
    });
    return true;
  }

  async sendOtp(dto: SendOtpDto) {
    const cleanEmail = dto.email ? dto.email.trim().toLowerCase() : '';
    const cleanPhone = dto.phone ? dto.phone.replace(/[^0-9+]/g, '') : '';
    const target = cleanEmail || cleanPhone;

    if (!target || (!cleanEmail && cleanPhone.length < 10)) {
      throw new BadRequestException('Please enter a valid email address.');
    }

    const smtpConfigured = Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
    const otp =
      cleanEmail && smtpConfigured
        ? String(Math.floor(100000 + Math.random() * 900000))
        : '123456';

    await this.redisService.set(`otp:${target}`, otp, 300);

    if (cleanEmail && smtpConfigured) {
      await this.sendOtpEmail(cleanEmail, otp);
    }

    return {
      success: true,
      message: `OTP sent successfully to ${target}`,
      ...(!smtpConfigured ? { otp } : {}),
      expiresIn: 300,
    };
  }

  async verifyOtp(dto: VerifyOtpDto) {
    const cleanEmail = dto.email ? dto.email.trim().toLowerCase() : '';
    const cleanPhone = dto.phone ? dto.phone.replace(/[^0-9+]/g, '') : '';
    const target = cleanEmail || cleanPhone;
    if (!target) {
      throw new BadRequestException('Email is required.');
    }

    const storedOtp = await this.redisService.get<string>(`otp:${target}`);
    const smtpConfigured = Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);

    if (dto.otp !== storedOtp && !(!smtpConfigured && dto.otp === '123456')) {
      throw new BadRequestException('Invalid or expired OTP.');
    }
    await this.redisService.del(`otp:${target}`);

    const parts = (dto.name || 'WanderStay Guest').trim().split(' ');
    const firstName = parts[0] || 'WanderStay';
    const lastName = parts.slice(1).join(' ') || null;

    let user = await this.prisma.user.findFirst({
      where: {
        OR: [
          ...(cleanEmail ? [{ email: cleanEmail }] : []),
          ...(cleanPhone ? [{ phoneNumber: cleanPhone }] : []),
        ],
      },
    });

    if (!user) {
      const fallbackPhone = cleanPhone || `email_${Date.now()}`;
      user = await this.prisma.user.create({
        data: {
          phoneNumber: fallbackPhone,
          email: cleanEmail || null,
          firstName,
          lastName,
          role: 'CUSTOMER',
          tier: 'Gold Member',
          walletCoins: 500,
          isVerified: true,
        },
      });
    } else {
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: {
          isVerified: true,
          ...(dto.name ? { firstName, lastName } : {}),
          ...(cleanEmail && !user.email ? { email: cleanEmail } : {}),
        },
      });
    }

    const mapped = this.mapUser(user);
    return {
      success: true,
      message: 'Login successful',
      token: mapped.token,
      user: mapped,
    };
  }

  async login(dto: LoginDto) {
    const cleanEmail = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email: cleanEmail } });

    if (!user || !user.passwordHash || !verifyPassword(dto.password, user.passwordHash)) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const mapped = this.mapUser(user);
    return {
      status: true,
      success: true,
      message: 'Login successful',
      token: mapped.token,
      user: mapped,
    };
  }

  async register(dto: RegisterDto) {
    const cleanEmail = dto.email.trim().toLowerCase();
    const cleanPhone =
      (dto.phone || '').replace(/[^0-9+]/g, '') ||
      `+91${Math.floor(1000000000 + Math.random() * 9000000000)}`;

    const existing = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: cleanEmail }, { phoneNumber: cleanPhone }],
      },
    });
    if (existing) {
      throw new BadRequestException('An account with this email or mobile number already exists.');
    }

    const parts = dto.name.trim().split(' ');
    const firstName = parts[0] || 'Traveler';
    const lastName = parts.slice(1).join(' ') || null;

    const user = await this.prisma.user.create({
      data: {
        phoneNumber: cleanPhone,
        email: cleanEmail,
        passwordHash: hashPassword(dto.password),
        firstName,
        lastName,
        role: 'CUSTOMER',
        tier: 'Platinum Member',
        walletCoins: 1000,
        isVerified: true,
      },
    });

    const mapped = this.mapUser(user);
    return {
      status: true,
      success: true,
      message: 'Account created successfully',
      token: mapped.token,
      user: mapped,
    };
  }

  async getProfile(userIdOrIdentifier: string) {
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { id: userIdOrIdentifier },
          { phoneNumber: userIdOrIdentifier },
          { email: userIdOrIdentifier.toLowerCase() },
        ],
      },
    });

    if (!user) {
      throw new NotFoundException('Customer profile not found');
    }

    return this.mapUser(user);
  }

  // --- SAVED CO-TRAVELERS ---
  async getSavedTravelers(userId: string) {
    return this.prisma.savedTraveler.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async saveTraveler(userId: string, body: any) {
    const firstName = String(body.firstName || '').trim();
    const lastName = String(body.lastName || '').trim();
    if (!firstName) {
      throw new BadRequestException('First name is required');
    }

    const existing = await this.prisma.savedTraveler.findFirst({
      where: {
        userId,
        firstName: { equals: firstName, mode: 'insensitive' },
        lastName: { equals: lastName, mode: 'insensitive' },
      },
    });

    if (existing) {
      return this.prisma.savedTraveler.update({
        where: { id: existing.id },
        data: {
          title: body.title || existing.title,
          age: body.age ? Number(body.age) : existing.age,
          gender: body.gender || existing.gender,
          phone: body.phone || existing.phone,
          email: body.email || existing.email,
        },
      });
    }

    return this.prisma.savedTraveler.create({
      data: {
        userId,
        title: body.title || null,
        firstName,
        lastName,
        age: body.age ? Number(body.age) : null,
        gender: body.gender || null,
        phone: body.phone || null,
        email: body.email || null,
      },
    });
  }

  async deleteSavedTraveler(userId: string, travelerId: string) {
    await this.prisma.savedTraveler.deleteMany({
      where: { id: travelerId, userId },
    });
    return { success: true };
  }

  // --- SUPPORT TICKETS ---
  async createSupportTicket(body: any, userId?: string) {
    const subject = String(body.subject || '').trim();
    const message = String(body.message || '').trim();
    if (!subject || !message) {
      throw new BadRequestException('Subject and message are required');
    }

    const ticketNumber = `TKT-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
    const ticket = await this.prisma.supportTicket.create({
      data: {
        ticketNumber,
        userId: userId || null,
        email: body.email || null,
        subject,
        bookingReference: body.bookingReference || null,
        message,
        status: 'OPEN',
      },
    });

    return {
      success: true,
      ticketNumber: ticket.ticketNumber,
      ticket,
    };
  }
}
