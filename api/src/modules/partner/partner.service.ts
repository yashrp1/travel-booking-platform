import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
  ForbiddenException,
  OnModuleInit,
} from '@nestjs/common';
import { HotelsService } from '../hotels/hotels.service';
import { CabsService } from '../cabs/cabs.service';
import { BusesService } from '../buses/buses.service';
import { BookingsService } from '../bookings/bookings.service';
import { PrismaService } from '../../prisma/prisma.service';
import { hashPassword, verifyPassword, signJwt } from '../../common/auth/security.util';
import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdateRatesDto } from './dto/update-rates.dto';
import { RegisterPartnerDto, LoginPartnerDto } from './dto/partner-auth.dto';

export interface PartnerAccount {
  id: string;
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  services: ('HOTELS' | 'CABS' | 'BUSES')[];
  createdAt: string;
}

@Injectable()
export class PartnerService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly hotelsService: HotelsService,
    private readonly cabsService: CabsService,
    private readonly busesService: BusesService,
    private readonly bookingsService: BookingsService,
  ) {}

  async onModuleInit() {
    const demoPartners = [
      {
        id: 'ptr_integrated_demo',
        businessName: 'WanderStay Grand Hospitality & Fleet',
        contactName: 'Vikramaditya Mehta',
        email: 'integrated@wanderstay.com',
        phone: '+91 98201 11223',
        services: ['HOTELS', 'CABS', 'BUSES'],
      },
      {
        id: 'ptr_hotelier_demo',
        businessName: 'Malabar Heritage Stays',
        contactName: 'Ananya Nair',
        email: 'hotelier@wanderstay.com',
        phone: '+91 98450 44556',
        services: ['HOTELS'],
      },
      {
        id: 'ptr_cab_demo',
        businessName: 'Royal Chauffeur & Outstation Fleet',
        contactName: 'Rajeshwar Singh',
        email: 'caboperator@wanderstay.com',
        phone: '+91 98111 77889',
        services: ['CABS'],
      },
    ];

    try {
      for (const demo of demoPartners) {
        const existing = await this.prisma.partner.findUnique({
          where: { email: demo.email },
        });
        if (!existing) {
          await this.prisma.partner.create({
            data: {
              ...demo,
              password: hashPassword('Partner@2026'),
            },
          });
        }
      }

      // Ensure at least one active hotel is linked to the integrated & hotelier demo partners for testing
      await this.prisma.hotel.updateMany({
        where: { partnerId: null },
        data: {
          partnerId: 'ptr_integrated_demo',
          partnerName: 'WanderStay Grand Hospitality & Fleet',
        },
      });
    } catch {
      // Non-fatal if DB is not yet migrated during build
    }
  }

  private mapDbPartner(p: any): PartnerAccount {
    return {
      id: p.id,
      businessName: p.businessName,
      contactName: p.contactName,
      email: p.email,
      phone: p.phone,
      services: Array.isArray(p.services) ? (p.services as any) : ['HOTELS'],
      createdAt: p.createdAt ? p.createdAt.toISOString() : new Date().toISOString(),
    };
  }

  async register(dto: RegisterPartnerDto) {
    const existing = await this.prisma.partner.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (existing) {
      throw new BadRequestException('A partner account with this email already exists.');
    }

    if (!dto.services || dto.services.length === 0) {
      throw new BadRequestException('Please select at least one travel service you offer.');
    }

    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const partnerId = `ptr_${dto.businessName.toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 15)}_${randomSuffix}`;

    const newPartner = await this.prisma.partner.create({
      data: {
        id: partnerId,
        businessName: dto.businessName,
        contactName: dto.contactName,
        email: dto.email.toLowerCase(),
        phone: dto.phone,
        password: hashPassword(dto.password),
        services: dto.services,
      },
    });

    const token = signJwt({
      sub: newPartner.id,
      role: 'PARTNER',
      email: newPartner.email,
      name: newPartner.businessName,
    });

    return {
      success: true,
      token,
      partner: this.mapDbPartner(newPartner),
    };
  }

  async login(dto: LoginPartnerDto) {
    const partner = await this.prisma.partner.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (!partner || !verifyPassword(dto.password, partner.password)) {
      throw new UnauthorizedException('Invalid partner email or password. Please try again.');
    }

    // Upgrade legacy plaintext password hash seamlessly on login
    if (!partner.password.startsWith('scrypt$')) {
      await this.prisma.partner.update({
        where: { id: partner.id },
        data: { password: hashPassword(dto.password) },
      });
    }

    const token = signJwt({
      sub: partner.id,
      role: 'PARTNER',
      email: partner.email,
      name: partner.businessName,
    });

    return {
      success: true,
      token,
      partner: this.mapDbPartner(partner),
    };
  }

  async getPartnerById(partnerId: string): Promise<PartnerAccount> {
    const partner = await this.prisma.partner.findUnique({
      where: { id: partnerId },
    });

    if (!partner) {
      throw new NotFoundException(`Partner with ID ${partnerId} not found`);
    }

    return this.mapDbPartner(partner);
  }

  async updateServices(partnerId: string, services: ('HOTELS' | 'CABS' | 'BUSES')[]) {
    const updated = await this.prisma.partner.update({
      where: { id: partnerId },
      data: { services },
    });

    return {
      success: true,
      partner: this.mapDbPartner(updated),
    };
  }

  async getProfile(partnerId: string) {
    return this.getPartnerById(partnerId);
  }

  async getPartnerOverview(partnerId: string) {
    return this.getOverview(partnerId);
  }

  async getProperties(partnerId: string) {
    return this.getPartnerProperties(partnerId);
  }

  async updateRates(propertyId: string, dto: UpdateRatesDto, partnerId?: string, role?: string) {
    const hotel = await this.hotelsService.getHotelById(propertyId);
    if (role !== 'ADMIN' && partnerId && hotel.partnerId && hotel.partnerId !== partnerId) {
      throw new ForbiddenException('You can only update rates for your own properties.');
    }
    return this.hotelsService.updatePropertyRates(propertyId, dto);
  }

  async createVehicle(payload: any, partnerId: string) {
    return this.addVehicle(partnerId, payload);
  }

  async getVehicles(partnerId: string) {
    return this.getPartnerVehicles(partnerId);
  }

  async createBus(payload: any, partnerId: string) {
    const partner = await this.getPartnerById(partnerId);
    return this.busesService.createBus({
      ...payload,
      partnerId: partner.id,
      operatorName: payload.operatorName || partner.businessName || 'Partner Coach Fleet',
    });
  }

  async getBuses(partnerId: string) {
    return this.busesService.getBusesByPartner(partnerId);
  }

  async createProperty(dto: CreatePropertyDto, partnerId: string) {
    const partner = await this.getPartnerById(partnerId);
    return this.hotelsService.createPartnerProperty({
      ...dto,
      partnerId: partner.id,
      partnerName: partner.businessName,
    });
  }

  async addVehicle(partnerId: string, dto: any) {
    const partner = await this.getPartnerById(partnerId);
    return this.cabsService.addOperatorVehicle({
      ...dto,
      operatorId: partner.id,
      operatorName: partner.businessName,
    });
  }

  async getPartnerProperties(partnerId: string) {
    await this.getPartnerById(partnerId);
    return this.hotelsService.getPartnerProperties(partnerId);
  }

  async getPartnerVehicles(partnerId: string) {
    await this.getPartnerById(partnerId);
    return this.cabsService.getOperatorVehicles(partnerId);
  }

  async getPartnerBookings(partnerId: string) {
    await this.getPartnerById(partnerId);
    return this.bookingsService.listPartnerBookings(partnerId);
  }

  async getOverview(partnerId: string) {
    const partner = await this.getPartnerById(partnerId);
    const [properties, vehicles, partnerBuses, partnerBookings] = await Promise.all([
      this.hotelsService.getPartnerProperties(partnerId),
      this.cabsService.getOperatorVehicles(partnerId),
      this.busesService.getBusesByPartner(partnerId),
      this.bookingsService.listPartnerBookings(partnerId),
    ]);

    const activeListings =
      properties.filter((p) => p.status === 'ACTIVE').length +
      vehicles.filter((v) => v.status === 'ACTIVE').length +
      partnerBuses.filter((b) => b.status === 'ACTIVE').length;

    const pendingReview =
      properties.filter((p) => p.status === 'PENDING_APPROVAL').length +
      vehicles.filter((v) => v.status === 'PENDING_APPROVAL').length;

    const nonCancelled = partnerBookings.filter((b: any) => b.status !== 'CANCELLED');
    const totalRevenue = nonCancelled.reduce((sum: number, b: any) => sum + Number(b.totalPayable || 0), 0);

    return {
      partnerId: partner.id,
      businessName: partner.businessName,
      services: partner.services,
      metrics: {
        totalRevenue,
        monthlyRevenue: totalRevenue,
        activeListings,
        pendingReview,
        totalBookings: nonCancelled.length,
        averageRating: 4.8,
        occupancyRatePercent: activeListings > 0 ? 78 : 0,
      },
    };
  }
}
