import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { HotelsService } from '../hotels/hotels.service';
import { CabsService } from '../cabs/cabs.service';
import { BusesService } from '../buses/buses.service';
import { BookingsService } from '../bookings/bookings.service';
import { AdminLoginDto } from './dto/admin-login.dto';
import { ApprovalDecisionDto } from './dto/approval-decision.dto';
import { CouponsService } from '../coupons/coupons.service';
import { verifyPassword, signJwt } from '../../common/auth/security.util';

@Injectable()
export class AdminService {
  private readonly adminEmail = (process.env.ADMIN_EMAIL || 'admin@wanderstay.com').toLowerCase();
  private readonly adminPassword = process.env.ADMIN_PASSWORD || 'SuperAdmin@2026';
  private readonly adminPasswordHash = process.env.ADMIN_PASSWORD_HASH;

  private readonly superAdminMeta = {
    id: 'usr_super_admin_01',
    name: 'Chief Operations Officer',
    role: 'ADMIN' as const,
    permissions: [
      'MANAGE_PROPERTIES',
      'MANAGE_FLEET',
      'MANAGE_BUSES',
      'APPROVE_SUPPLIERS',
      'FINANCIAL_OVERVIEW',
      'TOGGLE_INVENTORY',
      'CANCEL_BOOKINGS',
    ],
  };

  constructor(
    private readonly prisma: PrismaService,
    private readonly hotelsService: HotelsService,
    private readonly cabsService: CabsService,
    private readonly busesService: BusesService,
    private readonly bookingsService: BookingsService,
    private readonly couponsService: CouponsService,
  ) {}

  async login(dto: AdminLoginDto) {
    const cleanEmail = dto.email.trim().toLowerCase();
    const isMasterEmail =
      cleanEmail === this.adminEmail || cleanEmail === 'superadmin@wanderstay.com';

    const passwordValid = this.adminPasswordHash
      ? verifyPassword(dto.password, this.adminPasswordHash)
      : dto.password === this.adminPassword;

    if (!isMasterEmail || !passwordValid) {
      throw new UnauthorizedException('Invalid Super Admin credentials. Please check your credentials.');
    }

    const sessionToken = signJwt({
      sub: this.superAdminMeta.id,
      role: 'ADMIN',
      email: cleanEmail,
      name: this.superAdminMeta.name,
    });

    return {
      success: true,
      token: sessionToken,
      user: {
        id: this.superAdminMeta.id,
        email: cleanEmail,
        name: this.superAdminMeta.name,
        role: 'SUPER_ADMIN',
        permissions: this.superAdminMeta.permissions,
      },
    };
  }

  async getOverview() {
    const [properties, vehicles, buses, bookings] = await Promise.all([
      this.hotelsService.getAllPropertiesForAdmin(),
      this.cabsService.getAllVehiclesForAdmin(),
      this.busesService.getAllBuses(),
      this.bookingsService.listAllBookings(),
    ]);

    const activeHotels = properties.filter((p: any) => p.status === 'ACTIVE').length;
    const activeCabs = vehicles.filter((v: any) => v.status === 'ACTIVE').length;
    const activeBuses = buses.filter((b: any) => b.status === 'ACTIVE').length;

    const totalRevenue = bookings
      .filter((b: any) => b.status !== 'CANCELLED')
      .reduce((sum: number, b: any) => sum + (b.totalPayable || b.baseAmount || 0), 0);

    return {
      activeHotels,
      activeCabs,
      activeBuses,
      totalBookings: bookings.length,
      grossVolumeInr: totalRevenue,
      commissionEarnedInr: Math.round(totalRevenue * 0.12),
      growthRateMonthOverMonth: '+24.5%',
    };
  }

  async getPendingApprovals() {
    const [properties, vehicles] = await Promise.all([
      this.hotelsService.getPendingApprovals(),
      this.cabsService.getPendingVehicles(),
    ]);

    return {
      properties,
      vehicles,
      totalPending: properties.length + vehicles.length,
    };
  }

  async processApprovalDecision(dto: ApprovalDecisionDto) {
    if (dto.type === 'PROPERTY') {
      const property = await this.hotelsService.setApprovalDecision(dto.id, dto.decision, dto.notes);
      return {
        success: true,
        data: property,
        message: `Property ${property.name} has been ${dto.decision === 'APPROVE' ? 'APPROVED' : 'REJECTED'}.`,
      };
    } else {
      const vehicle = await this.cabsService.setVehicleApproval(dto.id, dto.decision, dto.notes);
      return {
        success: true,
        data: vehicle,
        message: `Vehicle ${vehicle.name} has been ${dto.decision === 'APPROVE' ? 'APPROVED' : 'REJECTED'}.`,
      };
    }
  }

  async getAllProperties() {
    return this.hotelsService.getAllPropertiesForAdmin();
  }

  async togglePropertyStatus(id: string) {
    return this.hotelsService.togglePropertyStatus(id);
  }

  async getAllVehicles() {
    return this.cabsService.getAllVehiclesForAdmin();
  }

  async toggleVehicleStatus(id: string) {
    return this.cabsService.toggleVehicleStatus(id);
  }

  async getAllBuses() {
    return this.busesService.getAllBuses();
  }

  async createBus(dto: any) {
    return this.busesService.createBus(dto);
  }

  async toggleBusStatus(id: string) {
    return this.busesService.toggleBusStatus(id);
  }

  async deleteBus(id: string) {
    return this.busesService.deleteBus(id);
  }

  async getAllBookings() {
    return this.bookingsService.listAllBookings();
  }

  async getAllCoupons() {
    return this.couponsService.getActiveCoupons();
  }

  async createCoupon(dto: any) {
    return this.couponsService.createCoupon(dto);
  }

  private defaultSiteConfig() {
    return {
      id: 'default',
      brandName: 'WanderStay',
      supportEmail: 'support@wanderstay.com',
      supportPhone: '+91 1800-102-9876',
      enableHotels: true,
      enableCabs: true,
      enableBuses: true,
      enableOffers: true,
      enableMyTrips: true,
      enableCurrencySelector: true,
      enableThemeToggle: true,
      enableAirportTransfers: true,
      enableRoundTripBuses: true,
      enableRouteMaps: true,
      enableZeroCancellation: true,
      enableWalletCoins: true,
      enableGstInvoicing: true,
      enableSavedTravelers: true,
      enablePayAtHotel: true,
      enableReviews: true,
      showPopularDestinations: true,
      showOffersSection: true,
      showFeaturedHotels: true,
      showCabFleetShowcase: true,
      showWhyChooseUs: true,
      heroTagline: 'TRAVEL MADE SIMPLE',
      heroTitle: 'Discover Stays & Rides for Your Next Journey',
      heroSubtitle:
        'Book verified boutique stays, highway chauffeur cabs, and luxury intercity buses — all in one seamless trip planner.',
      announcementText: '',
      maintenanceMode: false,
    };
  }

  async getSiteConfig() {
    try {
      const config = await this.prisma.platformConfig.findUnique({ where: { id: 'default' } });
      if (config) return config;
      return await this.prisma.platformConfig.create({ data: { id: 'default' } });
    } catch {
      return this.defaultSiteConfig();
    }
  }

  async updateSiteConfig(dto: any) {
    const boolKeys = [
      'enableHotels',
      'enableCabs',
      'enableBuses',
      'enableOffers',
      'enableMyTrips',
      'enableCurrencySelector',
      'enableThemeToggle',
      'enableAirportTransfers',
      'enableRoundTripBuses',
      'enableRouteMaps',
      'enableZeroCancellation',
      'enableWalletCoins',
      'enableGstInvoicing',
      'enableSavedTravelers',
      'enablePayAtHotel',
      'enableReviews',
      'showPopularDestinations',
      'showOffersSection',
      'showFeaturedHotels',
      'showCabFleetShowcase',
      'showWhyChooseUs',
      'maintenanceMode',
    ];
    const strKeys = [
      'brandName',
      'supportEmail',
      'supportPhone',
      'heroTagline',
      'heroTitle',
      'heroSubtitle',
      'announcementText',
    ];

    const allowed: Record<string, any> = {};
    for (const k of boolKeys) {
      if (typeof dto[k] === 'boolean') allowed[k] = dto[k];
    }
    for (const k of strKeys) {
      if (typeof dto[k] === 'string') allowed[k] = dto[k].trim();
    }

    return this.prisma.platformConfig.upsert({
      where: { id: 'default' },
      update: allowed,
      create: { id: 'default', ...allowed },
    });
  }
}
