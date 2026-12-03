import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { HotelSearchDto } from './dto/hotel-search.dto';

export interface PropertyRoom {
  id: string;
  name: string;
  sqft: number;
  bed: string;
  price: number;
  inclusions: string[];
  totalInventory?: number;
  availableRooms?: number;
}

export interface PropertyItem {
  id: string;
  name: string;
  slug: string;
  propertyType: 'HOTEL' | 'RESORT' | 'HOMESTAY' | 'VILLA';
  starRating: number;
  userRating: number;
  reviewCount: number;
  city: string;
  area: string;
  address?: string;
  distanceFromBeach: string;
  thumbnailUrl: string;
  images?: string[];
  pricePerNight: number;
  originalPrice: number;
  taxesAndFees: number;
  freeCancellation: boolean;
  breakfastIncluded: boolean;
  amenities?: string[];
  status: 'ACTIVE' | 'PENDING_APPROVAL' | 'REJECTED' | 'SUSPENDED';
  partnerId?: string;
  partnerName?: string;
  icalImportUrl?: string;
  channelWebhookUrl?: string;
  channelApiKey?: string;
  rejectionReason?: string;
  createdAt: string;
  rooms: PropertyRoom[];
}

@Injectable()
export class HotelsService {
  constructor(private readonly prisma: PrismaService) {}

  private normalizeUtcDate(dateStr: string): Date | null {
    if (!dateStr) return null;
    const match = String(dateStr).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    }
    const parsed = new Date(dateStr);
    if (Number.isNaN(parsed.getTime())) return null;
    return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
  }

  private toIsoDateKey(d: Date): string {
    return d.toISOString().slice(0, 10);
  }

  private enumerateNightDates(checkInStr?: string, checkOutStr?: string): Date[] {
    const start = checkInStr ? this.normalizeUtcDate(checkInStr) : null;
    if (!start) return [];
    const endRaw = checkOutStr ? this.normalizeUtcDate(checkOutStr) : null;
    const end =
      endRaw && endRaw.getTime() > start.getTime()
        ? endRaw
        : new Date(start.getTime() + 24 * 60 * 60 * 1000);

    const nights: Date[] = [];
    let cursor = start.getTime();
    const limit = Math.min(end.getTime(), start.getTime() + 60 * 24 * 60 * 60 * 1000);
    while (cursor < limit) {
      nights.push(new Date(cursor));
      cursor += 24 * 60 * 60 * 1000;
    }
    return nights;
  }

  private mapDbHotelToPropertyItem(
    h: any,
    nightDates: Date[] = [],
    includeChannelConfig = false,
  ): PropertyItem {
    const rooms: PropertyRoom[] = (h.roomTypes || []).map((rt: any) => {
      const basePrice = Number(rt.basePricePerNight) || 4500;
      const fallbackAvail = rt.availableRooms ?? 10;
      const totalInv = rt.totalInventory ?? 10;

      let effectiveAvail = fallbackAvail;
      let effectivePrice = basePrice;

      if (nightDates.length > 0 && Array.isArray(rt.inventories)) {
        const invMap = new Map<string, any>();
        for (const inv of rt.inventories) {
          if (inv?.date) {
            invMap.set(this.toIsoDateKey(new Date(inv.date)), inv);
          }
        }
        const nightAvails: number[] = [];
        const nightPrices: number[] = [];
        for (const d of nightDates) {
          const inv = invMap.get(this.toIsoDateKey(d));
          if (inv) {
            nightAvails.push(Math.max(0, Number(inv.availableRooms ?? 0)));
            nightPrices.push(inv.priceOverride != null ? Number(inv.priceOverride) : basePrice);
          } else {
            nightAvails.push(fallbackAvail);
            nightPrices.push(basePrice);
          }
        }
        effectiveAvail = Math.min(...nightAvails);
        effectivePrice = Math.round(
          nightPrices.reduce((sum, p) => sum + p, 0) / nightPrices.length,
        );
      }

      return {
        id: rt.id,
        name: rt.name,
        sqft: rt.areaSqft || 350,
        bed: rt.bedType || '1 King Bed',
        price: effectivePrice,
        inclusions: Array.isArray(rt.inclusions) ? rt.inclusions : ['Free High-Speed WiFi'],
        totalInventory: totalInv,
        availableRooms: effectiveAvail,
      };
    });

    const pricePerNight = Number(h.pricePerNight) || (rooms[0] ? rooms[0].price : 4500);
    const originalPrice = Number(h.originalPrice) || Math.round(pricePerNight * 1.3);
    const taxesAndFees = Number(h.taxesAndFees) || Math.round(pricePerNight * 0.18);

    return {
      id: h.id,
      name: h.name,
      slug: h.slug,
      propertyType: (h.propertyType as any) || 'HOTEL',
      starRating: h.starRating || 4,
      userRating: h.userRating || 4.8,
      reviewCount: h.reviewCount || 0,
      city: h.city,
      area: h.area || h.city,
      address: h.address,
      distanceFromBeach: h.distanceFromBeach || 'Prime Location',
      thumbnailUrl: h.thumbnailUrl || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800',
      images: Array.isArray(h.images) && h.images.length > 0 ? h.images : [h.thumbnailUrl],
      pricePerNight,
      originalPrice,
      taxesAndFees,
      freeCancellation: h.freeCancellationAvailable ?? true,
      breakfastIncluded: h.breakfastAvailable ?? true,
      amenities: Array.isArray(h.amenities) ? h.amenities : ['WiFi', 'Air Conditioning', 'Room Service'],
      status: (h.status as any) || (h.isActive ? 'ACTIVE' : 'SUSPENDED'),
      partnerId: h.partnerId || undefined,
      partnerName: h.partnerName || undefined,
      ...(includeChannelConfig
        ? {
            icalImportUrl: h.icalImportUrl || undefined,
            channelWebhookUrl: h.channelWebhookUrl || undefined,
            channelApiKey: h.channelApiKey || undefined,
          }
        : {}),
      createdAt: h.createdAt ? h.createdAt.toISOString() : new Date().toISOString(),
      rooms,
    };
  }

  async getDestinations(query = '') {
    try {
      const hotels = await this.prisma.hotel.findMany({
        where: { isActive: true },
        select: { city: true, state: true, propertyType: true },
      });

      const cityMap = new Map<string, { name: string; state: string; count: number; type: string }>();
      for (const h of hotels) {
        const cityKey = h.city.trim().toLowerCase();
        if (!cityMap.has(cityKey)) {
          cityMap.set(cityKey, {
            name: h.city.trim(),
            state: h.state || 'India',
            count: 1,
            type: h.propertyType === 'RESORT' ? 'HILL_STATION' : 'CITY',
          });
        } else {
          cityMap.get(cityKey)!.count += 1;
        }
      }

      const list = Array.from(cityMap.entries()).map(([key, val]) => ({
        id: `loc_${key.replace(/[^a-z0-9]/g, '_')}`,
        name: val.name,
        state: val.state,
        type: val.type,
        hotelCount: val.count,
      }));

      if (!query) return list;
      return list.filter((l) => l.name.toLowerCase().includes(query.toLowerCase()));
    } catch {
      return [];
    }
  }

  async searchDestinations(query = '') {
    return this.getDestinations(query);
  }

  async searchHotels(dto: HotelSearchDto) {
    try {
      const whereClause: any = {
        isActive: true,
        status: 'ACTIVE',
      };

      if (dto.destination) {
        whereClause.city = { contains: dto.destination, mode: 'insensitive' };
      }

      if (dto.starRatings && dto.starRatings.length > 0) {
        whereClause.starRating = { in: dto.starRatings };
      }

      if (dto.maxPrice) {
        whereClause.pricePerNight = { lte: dto.maxPrice };
      }

      const nightDates = this.enumerateNightDates(dto.checkInDate, dto.checkOutDate);

      const dbHotels = await this.prisma.hotel.findMany({
        where: whereClause,
        include: {
          roomTypes:
            nightDates.length > 0
              ? { include: { inventories: { where: { date: { in: nightDates } } } } }
              : true,
        },
        orderBy: { createdAt: 'desc' },
      });

      const results = dbHotels.map((h) => this.mapDbHotelToPropertyItem(h, nightDates));

      return {
        total: results.length,
        destination: dto.destination,
        checkInDate: dto.checkInDate,
        checkOutDate: dto.checkOutDate,
        hotels: results,
      };
    } catch {
      return {
        total: 0,
        destination: dto.destination,
        checkInDate: dto.checkInDate,
        checkOutDate: dto.checkOutDate,
        hotels: [],
      };
    }
  }

  async getHotelById(
    id: string,
    checkInDate?: string,
    checkOutDate?: string,
  ): Promise<PropertyItem> {
    try {
      const nightDates = this.enumerateNightDates(checkInDate, checkOutDate);
      const h = await this.prisma.hotel.findFirst({
        where: {
          OR: [{ id }, { slug: id }],
        },
        include: {
          roomTypes:
            nightDates.length > 0
              ? { include: { inventories: { where: { date: { in: nightDates } } } } }
              : true,
        },
      });

      if (!h) {
        throw new NotFoundException(`Property with ID ${id} not found in database`);
      }

      return this.mapDbHotelToPropertyItem(h, nightDates);
    } catch (err) {
      if (err instanceof NotFoundException) throw err;
      throw new NotFoundException(`Property with ID ${id} not found`);
    }
  }

  async getRooms(hotelId: string) {
    const hotel = await this.getHotelById(hotelId);
    return hotel.rooms;
  }

  // --- PARTNER & HOST METHODS ---

  async createPartnerProperty(payload: Partial<PropertyItem> & Record<string, any>) {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const id = `htl_${(payload.name || 'property').toLowerCase().replace(/[^a-z0-9]/g, '_')}_${randomSuffix}`;
    const slug = `${(payload.name || 'property').toLowerCase().replace(/[^a-z0-9]/g, '-')}-${(payload.city || 'india').toLowerCase()}-${randomSuffix}`;

    const roomsInput = payload.rooms && payload.rooms.length > 0 ? payload.rooms : [
      {
        id: `room_${randomSuffix}_std`,
        name: 'Standard Deluxe Room',
        sqft: 350,
        bed: '1 King Bed',
        price: Number(payload.pricePerNight) || Number((payload as any).basePrice) || 4500,
        inclusions: ['Free High-Speed WiFi', '24x7 Room Service', 'Complimentary Bottled Water'],
        totalInventory: 10,
        availableRooms: 10,
      },
    ];

    const pricePerNight =
      Number(payload.pricePerNight) ||
      Number((payload as any).discountedPrice) ||
      Number((payload as any).basePrice) ||
      (roomsInput[0] ? roomsInput[0].price : 4500);

    const originalPrice =
      Number(payload.originalPrice) ||
      Number((payload as any).basePrice) ||
      Math.round(pricePerNight * 1.3);

    const taxesAndFees = Math.round(pricePerNight * 0.18);
    const thumbUrl =
      payload.thumbnailUrl ||
      (payload as any).imageUrl ||
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800';

    const areaName =
      payload.area ||
      (payload.address ? payload.address.split(',')[0].trim() : payload.city || 'Central');

    const created = await this.prisma.hotel.create({
      data: {
        id,
        name: payload.name || 'Untitled Boutique Property',
        slug,
        propertyType: payload.propertyType || 'HOTEL',
        starRating: Number(payload.starRating) || 4,
        userRating: 4.8,
        reviewCount: 0,
        city: payload.city || 'Goa',
        state: payload.state || 'India',
        area: areaName,
        address: payload.address || `${areaName}, ${payload.city || 'India'}`,
        distanceFromBeach: payload.distanceFromBeach || 'Prime Location',
        thumbnailUrl: thumbUrl,
        images: payload.images || [thumbUrl],
        pricePerNight,
        originalPrice,
        taxesAndFees,
        freeCancellationAvailable: payload.freeCancellation ?? true,
        breakfastAvailable: payload.breakfastIncluded ?? true,
        amenities: payload.amenities || ['WiFi', 'Air Conditioning', 'Room Service'],
        status: 'PENDING_APPROVAL',
        isActive: false, // Requires SuperAdmin sign-off to appear on public guest search
        partnerId: payload.partnerId || 'partner_host',
        partnerName: payload.partnerName || 'Verified Partner Host',
        roomTypes: {
          create: roomsInput.map((r, i) => ({
            id: r.id || `room_${randomSuffix}_${i}`,
            name: r.name || 'Deluxe Room',
            areaSqft: Number(r.sqft) || 350,
            bedType: r.bed || '1 King Bed',
            basePricePerNight: Number(r.price) || pricePerNight,
            inclusions: r.inclusions || ['Free High-Speed WiFi'],
            totalInventory: Number(r.totalInventory) || 10,
            availableRooms: Number(r.availableRooms) || 10,
          })),
        },
      },
      include: { roomTypes: true },
    });

    return this.mapDbHotelToPropertyItem(created);
  }

  async getPartnerProperties(partnerId?: string) {
    try {
      const whereClause = partnerId ? { partnerId } : {};
      const hotels = await this.prisma.hotel.findMany({
        where: whereClause,
        include: { roomTypes: true },
        orderBy: { createdAt: 'desc' },
      });
      return hotels.map((h) => this.mapDbHotelToPropertyItem(h, [], true));
    } catch {
      return [];
    }
  }

  async updatePropertyRates(id: string, updateDto: { roomTypeId?: string; newPrice?: number; availableRooms?: number }) {
    if (updateDto.roomTypeId) {
      await this.prisma.roomType.update({
        where: { id: updateDto.roomTypeId },
        data: {
          ...(updateDto.newPrice && { basePricePerNight: Number(updateDto.newPrice) }),
          ...(updateDto.availableRooms !== undefined && { availableRooms: Number(updateDto.availableRooms) }),
        },
      });
    }

    if (updateDto.newPrice) {
      await this.prisma.hotel.update({
        where: { id },
        data: {
          pricePerNight: Number(updateDto.newPrice),
          taxesAndFees: Math.round(Number(updateDto.newPrice) * 0.18),
        },
      });
    }

    return this.getHotelById(id);
  }

  // --- SUPER ADMIN & PLATFORM AUDIT METHODS ---

  async getAllPropertiesForAdmin() {
    try {
      const hotels = await this.prisma.hotel.findMany({
        include: { roomTypes: true },
        orderBy: { createdAt: 'desc' },
      });
      return hotels.map((h) => this.mapDbHotelToPropertyItem(h, [], true));
    } catch {
      return [];
    }
  }

  async getPendingApprovals() {
    try {
      const hotels = await this.prisma.hotel.findMany({
        where: { status: 'PENDING_APPROVAL' },
        include: { roomTypes: true },
        orderBy: { createdAt: 'desc' },
      });
      return hotels.map((h) => this.mapDbHotelToPropertyItem(h, [], true));
    } catch {
      return [];
    }
  }

  async setApprovalDecision(id: string, decision: 'APPROVE' | 'REJECT', notes?: string) {
    const isApproved = decision === 'APPROVE';
    const updated = await this.prisma.hotel.update({
      where: { id },
      data: {
        status: isApproved ? 'ACTIVE' : 'REJECTED',
        isActive: isApproved,
      },
      include: { roomTypes: true },
    });
    return this.mapDbHotelToPropertyItem(updated);
  }

  async togglePropertyStatus(id: string) {
    const hotel = await this.getHotelById(id);
    const newStatus = hotel.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    const updated = await this.prisma.hotel.update({
      where: { id },
      data: {
        status: newStatus,
        isActive: newStatus === 'ACTIVE',
      },
      include: { roomTypes: true },
    });
    return this.mapDbHotelToPropertyItem(updated);
  }

  // --- PER-DATE INVENTORY, CHANNEL MANAGER & ICAL SYNC ---

  async getHotelInventory(hotelId: string, fromStr?: string, toStr?: string) {
    const hotel = await this.prisma.hotel.findFirst({
      where: { OR: [{ id: hotelId }, { slug: hotelId }] },
      include: { roomTypes: true },
    });
    if (!hotel) {
      throw new NotFoundException(`Property ${hotelId} not found`);
    }

    const today = new Date();
    const defaultFrom = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()),
    );
    const fromDate = (fromStr && this.normalizeUtcDate(fromStr)) || defaultFrom;
    const toDate =
      (toStr && this.normalizeUtcDate(toStr)) ||
      new Date(fromDate.getTime() + 14 * 24 * 60 * 60 * 1000);

    const nights = this.enumerateNightDates(
      this.toIsoDateKey(fromDate),
      this.toIsoDateKey(toDate),
    );
    const roomTypeIds = hotel.roomTypes.map((r) => r.id);

    const rows =
      roomTypeIds.length > 0 && nights.length > 0
        ? await this.prisma.roomInventory.findMany({
            where: {
              roomTypeId: { in: roomTypeIds },
              date: { in: nights },
            },
          })
        : [];

    const rowMap = new Map<string, any>();
    for (const row of rows) {
      rowMap.set(`${row.roomTypeId}_${this.toIsoDateKey(new Date(row.date))}`, row);
    }

    const calendar = nights.map((d) => {
      const dateKey = this.toIsoDateKey(d);
      return {
        date: dateKey,
        rooms: hotel.roomTypes.map((rt) => {
          const entry = rowMap.get(`${rt.id}_${dateKey}`);
          return {
            roomTypeId: rt.id,
            roomName: rt.name,
            totalRooms: entry?.totalRooms ?? rt.totalInventory ?? 10,
            bookedRooms: entry?.bookedRooms ?? 0,
            availableRooms: entry?.availableRooms ?? rt.availableRooms ?? 10,
            priceOverride: entry?.priceOverride != null ? Number(entry.priceOverride) : null,
            basePrice: Number(rt.basePricePerNight) || 4500,
          };
        }),
      };
    });

    return {
      hotelId: hotel.id,
      hotelName: hotel.name,
      icalImportUrl: hotel.icalImportUrl || '',
      channelWebhookUrl: hotel.channelWebhookUrl || '',
      channelApiKey: hotel.channelApiKey || '',
      rooms: hotel.roomTypes.map((rt) => ({
        id: rt.id,
        name: rt.name,
        totalInventory: rt.totalInventory,
        availableRooms: rt.availableRooms,
        basePrice: Number(rt.basePricePerNight),
      })),
      calendar,
    };
  }

  async updateHotelInventory(
    hotelId: string,
    payload: {
      updates?: Array<{
        roomTypeId: string;
        date: string;
        availableRooms?: number;
        priceOverride?: number | null;
      }>;
      icalImportUrl?: string;
      channelWebhookUrl?: string;
      channelApiKey?: string;
    },
  ) {
    const hotel = await this.prisma.hotel.findFirst({
      where: { OR: [{ id: hotelId }, { slug: hotelId }] },
      include: { roomTypes: true },
    });
    if (!hotel) {
      throw new NotFoundException(`Property ${hotelId} not found`);
    }

    if (
      payload.icalImportUrl !== undefined ||
      payload.channelWebhookUrl !== undefined ||
      payload.channelApiKey !== undefined
    ) {
      await this.prisma.hotel.update({
        where: { id: hotel.id },
        data: {
          ...(payload.icalImportUrl !== undefined && {
            icalImportUrl: payload.icalImportUrl.trim() || null,
          }),
          ...(payload.channelWebhookUrl !== undefined && {
            channelWebhookUrl: payload.channelWebhookUrl.trim() || null,
          }),
          ...(payload.channelApiKey !== undefined && {
            channelApiKey: payload.channelApiKey.trim() || null,
          }),
        },
      });
    }

    const roomMap = new Map(hotel.roomTypes.map((r) => [r.id, r]));
    let updatedCount = 0;

    for (const item of payload.updates || []) {
      const rt = roomMap.get(item.roomTypeId);
      const date = this.normalizeUtcDate(item.date);
      if (!rt || !date) continue;

      const totalRooms = rt.totalInventory || 10;
      const avail =
        item.availableRooms !== undefined
          ? Math.max(0, Math.min(totalRooms, Number(item.availableRooms)))
          : rt.availableRooms;

      await this.prisma.roomInventory.upsert({
        where: { roomTypeId_date: { roomTypeId: rt.id, date } },
        update: {
          ...(item.availableRooms !== undefined && {
            availableRooms: avail,
            bookedRooms: Math.max(0, totalRooms - avail),
          }),
          ...(item.priceOverride !== undefined && {
            priceOverride: item.priceOverride === null ? null : Number(item.priceOverride),
          }),
        },
        create: {
          roomTypeId: rt.id,
          date,
          totalRooms,
          bookedRooms: Math.max(0, totalRooms - avail),
          availableRooms: avail,
          priceOverride:
            item.priceOverride !== undefined && item.priceOverride !== null
              ? Number(item.priceOverride)
              : null,
        },
      });
      updatedCount++;
    }

    return { ok: true, updatedCount };
  }

  async handleChannelManagerAri(
    hotelId: string,
    apiKey: string,
    payload: {
      updates: Array<{
        roomTypeId: string;
        date: string;
        availableRooms?: number;
        priceOverride?: number | null;
      }>;
    },
  ) {
    const hotel = await this.prisma.hotel.findFirst({
      where: { OR: [{ id: hotelId }, { slug: hotelId }] },
    });
    if (!hotel) {
      throw new NotFoundException(`Property ${hotelId} not found`);
    }
    if (!hotel.channelApiKey || !apiKey || hotel.channelApiKey !== apiKey) {
      throw new UnauthorizedException('Invalid or missing Channel Manager API Key');
    }
    return this.updateHotelInventory(hotel.id, { updates: payload.updates || [] });
  }

  async generateHotelIcal(hotelId: string): Promise<string> {
    const hotel = await this.prisma.hotel.findFirst({
      where: { OR: [{ id: hotelId }, { slug: hotelId }] },
      include: { roomTypes: true },
    });
    if (!hotel) {
      throw new NotFoundException(`Property ${hotelId} not found`);
    }

    const bookings = await this.prisma.hotelBookingDetail.findMany({
      where: {
        hotelId: hotel.id,
        booking: { status: { in: ['CONFIRMED', 'PAYMENT_PENDING'] } },
      },
      include: { booking: true },
    });

    const blockedRows = await this.prisma.roomInventory.findMany({
      where: {
        roomTypeId: { in: hotel.roomTypes.map((r) => r.id) },
        availableRooms: 0,
      },
    });

    const formatIcalDate = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, '');
    const nowStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');

    const lines: string[] = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//WanderStay//ChannelSync//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      `X-WR-CALNAME:${hotel.name.replace(/[,;\n]/g, ' ')} - WanderStay`,
    ];

    for (const b of bookings) {
      lines.push(
        'BEGIN:VEVENT',
        `UID:${b.booking.bookingReference}@wanderstay.in`,
        `DTSTAMP:${nowStamp}`,
        `DTSTART;VALUE=DATE:${formatIcalDate(new Date(b.checkInDate))}`,
        `DTEND;VALUE=DATE:${formatIcalDate(new Date(b.checkOutDate))}`,
        `SUMMARY:Booked (${b.numberOfRooms}x ${b.roomName}) - ${b.booking.bookingReference}`,
        'STATUS:CONFIRMED',
        'END:VEVENT',
      );
    }

    for (const blk of blockedRows) {
      const start = new Date(blk.date);
      const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
      lines.push(
        'BEGIN:VEVENT',
        `UID:blk-${blk.roomTypeId}-${formatIcalDate(start)}@wanderstay.in`,
        `DTSTAMP:${nowStamp}`,
        `DTSTART;VALUE=DATE:${formatIcalDate(start)}`,
        `DTEND;VALUE=DATE:${formatIcalDate(end)}`,
        'SUMMARY:Closed / Sold Out on WanderStay',
        'STATUS:CONFIRMED',
        'END:VEVENT',
      );
    }

    lines.push('END:VCALENDAR');
    return lines.join('\r\n');
  }

  async syncHotelIcal(hotelId: string, overrideUrl?: string) {
    const hotel = await this.prisma.hotel.findFirst({
      where: { OR: [{ id: hotelId }, { slug: hotelId }] },
      include: { roomTypes: true },
    });
    if (!hotel) {
      throw new NotFoundException(`Property ${hotelId} not found`);
    }

    const feedUrl = (overrideUrl || hotel.icalImportUrl || '').trim();
    if (!feedUrl) {
      throw new BadRequestException('No external iCal (.ics) URL configured');
    }

    if (overrideUrl !== undefined) {
      await this.prisma.hotel.update({
        where: { id: hotel.id },
        data: { icalImportUrl: feedUrl },
      });
    }

    let icsText = '';
    try {
      const res = await fetch(feedUrl, { signal: AbortSignal.timeout(10000) });
      if (!res.ok) {
        throw new BadRequestException(`iCal feed returned HTTP ${res.status}`);
      }
      icsText = await res.text();
    } catch (err: any) {
      if (err instanceof BadRequestException) throw err;
      throw new BadRequestException(
        `Failed to fetch iCal feed: ${err?.message || 'network error'}`,
      );
    }

    const eventBlocks = icsText.split(/BEGIN:VEVENT/i).slice(1);
    const blockedDateKeys = new Set<string>();

    const parseIcalToken = (raw: string): Date | null => {
      const m = raw.trim().match(/(\d{4})(\d{2})(\d{2})/);
      if (!m) return null;
      return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    };

    for (const block of eventBlocks) {
      const dtStartMatch = block.match(/DTSTART[^:]*:([^\r\n]+)/i);
      const dtEndMatch = block.match(/DTEND[^:]*:([^\r\n]+)/i);
      if (!dtStartMatch) continue;
      const start = parseIcalToken(dtStartMatch[1]);
      if (!start) continue;
      const end =
        (dtEndMatch && parseIcalToken(dtEndMatch[1])) ||
        new Date(start.getTime() + 24 * 60 * 60 * 1000);
      const nights = this.enumerateNightDates(
        this.toIsoDateKey(start),
        this.toIsoDateKey(end),
      );
      for (const n of nights) {
        blockedDateKeys.add(this.toIsoDateKey(n));
      }
    }

    let datesBlocked = 0;
    for (const dateKey of blockedDateKeys) {
      const date = this.normalizeUtcDate(dateKey);
      if (!date) continue;
      for (const rt of hotel.roomTypes) {
        const totalRooms = rt.totalInventory || 10;
        await this.prisma.roomInventory.upsert({
          where: { roomTypeId_date: { roomTypeId: rt.id, date } },
          update: {
            availableRooms: 0,
            bookedRooms: totalRooms,
          },
          create: {
            roomTypeId: rt.id,
            date,
            totalRooms,
            bookedRooms: totalRooms,
            availableRooms: 0,
          },
        });
      }
      datesBlocked++;
    }

    return {
      ok: true,
      eventsParsed: eventBlocks.length,
      datesBlocked,
      icalImportUrl: feedUrl,
    };
  }
}
