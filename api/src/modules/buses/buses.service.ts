import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { BusSearchDto, CreateBusDto } from './dto/bus.dto';

export interface BusItem {
  id: string;
  operatorName: string;
  partnerId?: string;
  busType: string;
  fromCity: string;
  toCity: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  fare: number;
  originalFare: number;
  rating: number;
  reviewCount: number;
  totalSeats: number;
  availableSeats: number;
  amenities: string[];
  boardingPoints: string[];
  droppingPoints: string[];
  registrationNumber?: string;
  status: 'ACTIVE' | 'SUSPENDED';
  createdAt: string;
  seats?: {
    id: string;
    number: string;
    deck: 'LOWER' | 'UPPER';
    type: 'SLEEPER' | 'SEATER';
    isBooked: boolean;
    fare: number;
  }[];
}

@Injectable()
export class BusesService {
  constructor(private readonly prisma: PrismaService) {}

  private mapDbBus(b: any, bookedSeatSet = new Set<string>()): BusItem {
    const totalSeats = b.totalSeats || 36;
    const seats = this.generateSeats(Number(b.fare), totalSeats, bookedSeatSet);
    const actualAvailable = Math.max(0, totalSeats - bookedSeatSet.size);

    return {
      id: b.id,
      operatorName: b.operatorName,
      partnerId: b.partnerId || undefined,
      busType: b.busType,
      fromCity: b.fromCity,
      toCity: b.toCity,
      departureTime: b.departureTime,
      arrivalTime: b.arrivalTime,
      duration: b.duration,
      fare: Number(b.fare),
      originalFare: Number(b.originalFare) || Math.round(Number(b.fare) * 1.25),
      rating: b.rating || 4.5,
      reviewCount: b.reviewCount || 0,
      totalSeats,
      availableSeats: bookedSeatSet.size > 0 ? actualAvailable : (b.availableSeats ?? totalSeats),
      amenities: Array.isArray(b.amenities) ? b.amenities : ['Water Bottle', 'Charging Point', 'Blankets'],
      boardingPoints: Array.isArray(b.boardingPoints) ? b.boardingPoints : [`${b.fromCity} Main Stand`],
      droppingPoints: Array.isArray(b.droppingPoints) ? b.droppingPoints : [`${b.toCity} Bus Terminal`],
      registrationNumber: b.registrationNumber,
      status: (b.status as any) || 'ACTIVE',
      createdAt: b.createdAt ? b.createdAt.toISOString() : new Date().toISOString(),
      seats,
    };
  }

  private generateSeats(baseFare: number, count = 36, bookedSeatSet = new Set<string>()) {
    const seats: any[] = [];
    for (let i = 1; i <= count; i++) {
      const isUpper = i > count / 2;
      const seatType = isUpper ? 'SLEEPER' : 'SEATER';
      const seatFare = isUpper ? baseFare + 250 : baseFare;
      const number = `${isUpper ? 'U' : 'L'}${((i - 1) % 18) + 1}`;
      seats.push({
        id: `seat_${i}`,
        number,
        deck: isUpper ? 'UPPER' : 'LOWER',
        type: seatType,
        isBooked: bookedSeatSet.has(number),
        fare: seatFare,
      });
    }
    return seats;
  }

  async getPopularRoutes() {
    try {
      const activeBuses = await this.prisma.bus.findMany({
        where: { status: 'ACTIVE' },
        select: { fromCity: true, toCity: true, fare: true, duration: true },
        orderBy: { fare: 'asc' },
      });

      if (activeBuses.length > 0) {
        const routeMap = new Map<string, { from: string; to: string; startingFare: number; duration: string; busesAvailable: number }>();
        for (const b of activeBuses) {
          const key = `${b.fromCity.toLowerCase()}->${b.toCity.toLowerCase()}`;
          const existing = routeMap.get(key);
          if (!existing) {
            routeMap.set(key, {
              from: b.fromCity,
              to: b.toCity,
              startingFare: Number(b.fare),
              duration: b.duration,
              busesAvailable: 1,
            });
          } else {
            existing.busesAvailable += 1;
            existing.startingFare = Math.min(existing.startingFare, Number(b.fare));
          }
        }
        return Array.from(routeMap.values()).slice(0, 6);
      }
    } catch {
      // fallback below
    }

    return [
      { from: 'New Delhi', to: 'Manali', startingFare: 1199, duration: '11h 30m', busesAvailable: 0 },
      { from: 'Mumbai', to: 'Goa', startingFare: 999, duration: '12h 00m', busesAvailable: 0 },
      { from: 'Bengaluru', to: 'Hyderabad', startingFare: 850, duration: '8h 45m', busesAvailable: 0 },
    ];
  }

  async searchBuses(dto: BusSearchDto) {
    try {
      const whereClause: any = { status: 'ACTIVE' };
      if (dto.fromCity) {
        whereClause.fromCity = { contains: dto.fromCity, mode: 'insensitive' };
      }
      if (dto.toCity) {
        whereClause.toCity = { contains: dto.toCity, mode: 'insensitive' };
      }

      const list = await this.prisma.bus.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
      });

      const travelDate = dto.travelDate || new Date().toISOString().split('T')[0];
      const busIds = list.map((b) => b.id);
      const reservations = busIds.length > 0
        ? await this.prisma.busSeatReservation.findMany({
            where: {
              busId: { in: busIds },
              travelDate,
              status: 'BOOKED',
            },
          })
        : [];

      const bookedByBus = new Map<string, Set<string>>();
      for (const r of reservations) {
        if (!bookedByBus.has(r.busId)) {
          bookedByBus.set(r.busId, new Set<string>());
        }
        bookedByBus.get(r.busId)!.add(r.seatNumber);
      }

      return {
        from: dto.fromCity,
        to: dto.toCity,
        date: travelDate,
        total: list.length,
        buses: list.map((b) => this.mapDbBus(b, bookedByBus.get(b.id) || new Set<string>())),
      };
    } catch {
      return {
        from: dto.fromCity,
        to: dto.toCity,
        date: dto.travelDate,
        total: 0,
        buses: [],
      };
    }
  }

  async getBusById(id: string, travelDate?: string) {
    const bus = await this.prisma.bus.findUnique({ where: { id } });
    if (!bus) {
      throw new NotFoundException(`Bus with ID ${id} not found`);
    }

    const bookedSeatSet = new Set<string>();
    if (travelDate) {
      const reservations = await this.prisma.busSeatReservation.findMany({
        where: { busId: id, travelDate, status: 'BOOKED' },
      });
      reservations.forEach((r) => bookedSeatSet.add(r.seatNumber));
    }

    return this.mapDbBus(bus, bookedSeatSet);
  }

  async createBus(dto: CreateBusDto & { partnerId?: string }) {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const id = `bus_${dto.operatorName.toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 10)}_${randomSuffix}`;

    const created = await this.prisma.bus.create({
      data: {
        id,
        operatorName: dto.operatorName,
        partnerId: dto.partnerId || null,
        busType: dto.busType,
        fromCity: dto.fromCity,
        toCity: dto.toCity,
        departureTime: dto.departureTime,
        arrivalTime: dto.arrivalTime,
        duration: dto.duration || '8h 30m',
        fare: Number(dto.fare),
        originalFare: Math.round(Number(dto.fare) * 1.25),
        rating: 4.8,
        reviewCount: 0,
        totalSeats: Number(dto.totalSeats) || 36,
        availableSeats: Number(dto.totalSeats) || 36,
        amenities: dto.amenities || ['Blanket', 'Charging Point', 'Reading Light'],
        boardingPoints: dto.boardingPoints || [`${dto.fromCity} Main Hub`],
        droppingPoints: dto.droppingPoints || [`${dto.toCity} Central Depot`],
        registrationNumber: dto.registrationNumber || `KA 01 F ${randomSuffix}`,
        status: 'ACTIVE',
      },
    });

    return this.mapDbBus(created);
  }

  async getBusesByPartner(partnerId?: string) {
    try {
      const list = await this.prisma.bus.findMany({
        where: partnerId ? { partnerId } : {},
        orderBy: { createdAt: 'desc' },
      });
      return list.map((b) => this.mapDbBus(b));
    } catch {
      return [];
    }
  }

  async getAllBusesForAdmin() {
    try {
      const list = await this.prisma.bus.findMany({
        orderBy: { createdAt: 'desc' },
      });
      return list.map((b) => this.mapDbBus(b));
    } catch {
      return [];
    }
  }

  async getAllBuses() {
    return this.getAllBusesForAdmin();
  }

  async toggleBusStatus(id: string) {
    const bus = await this.prisma.bus.findUnique({ where: { id } });
    if (!bus) {
      throw new NotFoundException(`Bus with ID ${id} not found`);
    }
    const newStatus = bus.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    const updated = await this.prisma.bus.update({
      where: { id },
      data: { status: newStatus },
    });
    return this.mapDbBus(updated);
  }

  async deleteBus(id: string) {
    const bus = await this.prisma.bus.delete({ where: { id } });
    return this.mapDbBus(bus);
  }
}
