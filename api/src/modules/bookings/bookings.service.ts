import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../common/redis/redis.service';
import { CouponsService } from '../coupons/coupons.service';
import { CabsService } from '../cabs/cabs.service';
import { InitiateHotelBookingDto } from './dto/initiate-booking.dto';

@Injectable()
export class BookingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly couponsService: CouponsService,
    private readonly cabsService: CabsService,
  ) {}

  private async ensureUserId(
    tx: any,
    params: { userId?: string; name: string; email?: string; phone: string },
  ): Promise<string> {
    if (params.userId) {
      const foundById = await tx.user.findUnique({ where: { id: params.userId } });
      if (foundById) return foundById.id;
    }

    const cleanPhone = (params.phone || '').replace(/[^0-9+]/g, '') || `+91${Date.now().toString().slice(-10)}`;
    const cleanEmail = params.email ? params.email.trim().toLowerCase() : null;

    const existing = await tx.user.findFirst({
      where: {
        OR: [
          { phoneNumber: cleanPhone },
          ...(cleanEmail ? [{ email: cleanEmail }] : []),
        ],
      },
    });
    if (existing) return existing.id;

    const [firstName, ...rest] = (params.name || 'Traveler').trim().split(' ');
    const created = await tx.user.create({
      data: {
        phoneNumber: cleanPhone,
        email: cleanEmail,
        firstName: firstName || 'Traveler',
        lastName: rest.join(' ') || null,
        role: 'CUSTOMER',
        isVerified: true,
      },
    });
    return created.id;
  }

  private mapBookingResponse(b: any) {
    const base: any = {
      id: b.id,
      bookingReference: b.bookingReference,
      userId: b.userId,
      category: b.category,
      status: b.status,
      paymentMode: b.paymentMode,
      currency: b.currency,
      baseAmount: Number(b.baseAmount),
      taxesAndFees: Number(b.taxesAndFees),
      discountAmount: Number(b.discountAmount),
      hasZeroCancellation: b.zeroCancellation,
      zeroCancellationInsurance: b.zeroCancellation,
      zeroCancellationFee: Number(b.zeroCancellationFee || 0),
      walletCoinsRedeemed: b.walletCoinsRedeemed || 0,
      couponCode: b.couponCode || undefined,
      gstinDetails: b.gstinDetails || null,
      totalPayable: Number(b.totalPayable),
      razorpayOrderId: b.payment?.razorpayOrderId || undefined,
      razorpayPaymentId: b.payment?.razorpayPaymentId || undefined,
      createdAt: b.createdAt ? b.createdAt.toISOString() : new Date().toISOString(),
    };

    if (b.hotelDetails) {
      Object.assign(base, {
        hotelId: b.hotelDetails.hotelId,
        hotelName: b.hotelDetails.hotelName,
        city: b.hotelDetails.city,
        partnerId: b.hotelDetails.partnerId,
        roomTypeId: b.hotelDetails.roomTypeId,
        roomName: b.hotelDetails.roomName,
        checkInDate: b.hotelDetails.checkInDate.toISOString().split('T')[0],
        checkOutDate: b.hotelDetails.checkOutDate.toISOString().split('T')[0],
        numberOfRooms: b.hotelDetails.numberOfRooms,
        leadGuestName: b.hotelDetails.leadGuestName,
        leadGuestEmail: b.hotelDetails.leadGuestEmail,
        leadGuestPhone: b.hotelDetails.leadGuestPhone,
        specialRequests: b.hotelDetails.specialRequests
          ? b.hotelDetails.specialRequests.split(', ')
          : [],
      });
    }

    if (b.cabDetails) {
      Object.assign(base, {
        cabVehicleId: b.cabDetails.cabVehicleId,
        cabName: b.cabDetails.cabName,
        operatorId: b.cabDetails.operatorId,
        tripType: b.cabDetails.tripType,
        sourceCity: b.cabDetails.sourceCity,
        destinationCity: b.cabDetails.destinationCity,
        pickupAddress: b.cabDetails.pickupAddress,
        dropAddress: b.cabDetails.dropAddress,
        pickupDate: b.cabDetails.pickupDateTime.toISOString().split('T')[0],
        passengerName: b.cabDetails.passengerName,
        passengerPhone: b.cabDetails.passengerPhone,
        passengerEmail: b.cabDetails.passengerEmail,
        tollTaxes: Number(b.cabDetails.tollTaxes || 0),
        baseFare: Number(b.baseAmount),
        gst: Number(b.taxesAndFees),
        assignedDriver: {
          name: b.cabDetails.driverName || 'Assigned Chauffeur',
          phone: b.cabDetails.driverPhone || '',
          vehicleNumber: b.cabDetails.vehicleNumber || 'Verified Cab',
          vehicleModel: b.cabDetails.vehicleModel || b.cabDetails.cabName,
          rating: 4.9,
        },
      });
    }

    if (b.busDetails) {
      Object.assign(base, {
        busId: b.busDetails.busId,
        busOperator: b.busDetails.operatorName,
        operatorName: b.busDetails.operatorName,
        partnerId: b.busDetails.partnerId,
        busType: b.busDetails.busType,
        fromCity: b.busDetails.fromCity,
        toCity: b.busDetails.toCity,
        travelDate: b.busDetails.travelDate,
        returnDate: b.busDetails.returnDate || undefined,
        tripType: b.busDetails.tripType,
        returnPnr: b.busDetails.returnPnr || undefined,
        departureTime: b.busDetails.departureTime,
        arrivalTime: b.busDetails.arrivalTime,
        seatNumbers: Array.isArray(b.busDetails.seatNumbers) ? b.busDetails.seatNumbers : [],
        boardingPoint: b.busDetails.boardingPoint,
        droppingPoint: b.busDetails.droppingPoint,
        passengerName: b.busDetails.passengerName,
        passengerEmail: b.busDetails.passengerEmail,
        passengerPhone: b.busDetails.passengerPhone,
        pnr: b.busDetails.pnr,
      });
    }

    return base;
  }

  async initiateHotelBooking(dto: InitiateHotelBookingDto, authUserId?: string) {
    const lockKey = `lock:room:${dto.roomTypeId}:${dto.checkInDate}`;
    const acquired = await this.redisService.acquireLock(lockKey, dto.guestEmail, 15000);
    if (!acquired) {
      throw new ConflictException(
        'This room is currently being reserved by another guest. Please try again in a few seconds.',
      );
    }

    try {
      const hotel = await this.prisma.hotel.findFirst({
        where: {
          OR: [{ id: dto.hotelId }, { slug: dto.hotelId }],
          isActive: true,
        },
        include: { roomTypes: true },
      });
      if (!hotel) {
        throw new NotFoundException(`Active hotel property ${dto.hotelId} not found`);
      }

      const roomType =
        hotel.roomTypes.find((r) => r.id === dto.roomTypeId) || hotel.roomTypes[0];
      if (!roomType) {
        throw new NotFoundException(`Room category ${dto.roomTypeId} not found`);
      }

      const inDate = new Date(dto.checkInDate);
      const outDate = new Date(dto.checkOutDate);
      if (Number.isNaN(inDate.getTime()) || Number.isNaN(outDate.getTime())) {
        throw new BadRequestException('Invalid check-in or check-out date');
      }
      const nights = Math.max(
        1,
        Math.ceil((outDate.getTime() - inDate.getTime()) / (1000 * 60 * 60 * 24)),
      );
      const roomsRequested = Math.max(1, Number(dto.numberOfRooms) || 1);

      const nightDates: Date[] = [];
      const startUtc = Date.UTC(inDate.getUTCFullYear(), inDate.getUTCMonth(), inDate.getUTCDate());
      const endUtcRaw = Date.UTC(outDate.getUTCFullYear(), outDate.getUTCMonth(), outDate.getUTCDate());
      const endUtc = endUtcRaw > startUtc ? endUtcRaw : startUtc + 24 * 60 * 60 * 1000;
      for (let t = startUtc; t < Math.min(endUtc, startUtc + 60 * 24 * 60 * 60 * 1000); t += 24 * 60 * 60 * 1000) {
        nightDates.push(new Date(t));
      }

      const existingInventories = await this.prisma.roomInventory.findMany({
        where: {
          roomTypeId: roomType.id,
          date: { in: nightDates },
        },
      });
      const invByDate = new Map<string, any>();
      for (const inv of existingInventories) {
        invByDate.set(new Date(inv.date).toISOString().slice(0, 10), inv);
      }

      const mealLabel = (dto.mealPlan || '').toUpperCase();
      const mealAddon = mealLabel.includes('MAP') || mealLabel.includes('DINNER')
        ? 2800
        : mealLabel.includes('BREAKFAST') || mealLabel.includes('CP')
        ? 1200
        : 0;

      const nightlyRate = Number(roomType.basePricePerNight) || Number(hotel.pricePerNight) || 4500;
      const roomStaySum = nightDates.reduce((sum, d) => {
        const inv = invByDate.get(d.toISOString().slice(0, 10));
        const rate = inv?.priceOverride != null ? Number(inv.priceOverride) : nightlyRate;
        return sum + rate;
      }, 0);
      const computedBase = (roomStaySum + mealAddon * nightDates.length) * roomsRequested;
      const baseAmount = computedBase > 0 ? computedBase : Number(dto.baseAmount);

      let discountAmount = 0;
      if (dto.couponCode) {
        try {
          const verified = await this.couponsService.verifyCoupon({
            code: dto.couponCode,
            orderAmount: baseAmount,
            category: 'HOTEL',
          });
          discountAmount = verified.discountAmount;
        } catch {
          discountAmount = 0;
        }
      }

      const zeroCancellationFee = dto.zeroCancellationInsurance ? 299 : 0;
      const walletDeduction = dto.walletCoinsRedeemed
        ? Math.min(500, Number(dto.walletCoinsRedeemed))
        : 0;
      const taxesAndFees = Math.round(baseAmount * 0.18);
      const totalPayable = Math.max(
        0,
        baseAmount + taxesAndFees + zeroCancellationFee - discountAmount - walletDeduction,
      );

      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const bookingReference = `MMT-HTL-${Date.now().toString().slice(-6)}-${randomSuffix}`;
      const payMode = dto.paymentMode === 'PAY_AT_HOTEL' ? 'PAY_AT_HOTEL' : 'PAY_NOW';
      const initialStatus = payMode === 'PAY_AT_HOTEL' ? 'CONFIRMED' : 'PAYMENT_PENDING';

      const created = await this.prisma.$transaction(async (tx) => {
        // Atomic per-date RoomInventory lock for each night in [checkIn, checkOut)
        const baseCapacity = roomType.availableRooms ?? roomType.totalInventory ?? 10;
        const totalCap = roomType.totalInventory ?? 10;

        for (const nightDate of nightDates) {
          const existingNight = await tx.roomInventory.findUnique({
            where: { roomTypeId_date: { roomTypeId: roomType.id, date: nightDate } },
          });

          if (existingNight) {
            const dec = await tx.roomInventory.updateMany({
              where: {
                id: existingNight.id,
                availableRooms: { gte: roomsRequested },
              },
              data: {
                availableRooms: { decrement: roomsRequested },
                bookedRooms: { increment: roomsRequested },
              },
            });
            if (dec.count === 0) {
              throw new ConflictException(
                `Sold out on ${nightDate.toISOString().slice(0, 10)} for ${roomType.name}. Please adjust dates or room category.`,
              );
            }
          } else {
            if (baseCapacity < roomsRequested) {
              throw new ConflictException(
                `Not enough rooms available in ${roomType.name}. Please choose another room category.`,
              );
            }
            await tx.roomInventory.create({
              data: {
                roomTypeId: roomType.id,
                date: nightDate,
                totalRooms: totalCap,
                bookedRooms: roomsRequested,
                availableRooms: Math.max(0, baseCapacity - roomsRequested),
              },
            });
          }
        }

        const userId = await this.ensureUserId(tx, {
          userId: authUserId,
          name: dto.guestName,
          email: dto.guestEmail,
          phone: dto.guestPhone,
        });

        const orderId = `order_rzp_${Date.now().toString().slice(-6)}${randomSuffix}`;

        return tx.booking.create({
          data: {
            bookingReference,
            userId,
            category: 'HOTEL',
            status: initialStatus,
            paymentMode: payMode,
            baseAmount,
            taxesAndFees,
            discountAmount,
            zeroCancellation: !!dto.zeroCancellationInsurance,
            zeroCancellationFee,
            walletCoinsRedeemed: walletDeduction,
            couponCode: dto.couponCode ? dto.couponCode.toUpperCase() : null,
            gstinDetails: dto.gstinDetails || undefined,
            totalPayable,
            hotelDetails: {
              create: {
                hotelId: hotel.id,
                hotelName: hotel.name,
                city: hotel.city,
                partnerId: hotel.partnerId,
                roomTypeId: roomType.id,
                roomName: roomType.name,
                checkInDate: inDate,
                checkOutDate: outDate,
                numberOfRooms: roomsRequested,
                leadGuestName: dto.guestName,
                leadGuestEmail: dto.guestEmail,
                leadGuestPhone: dto.guestPhone,
                specialRequests: Array.isArray(dto.specialRequests)
                  ? dto.specialRequests.join(', ')
                  : null,
              },
            },
            payment: {
              create: {
                gateway: 'RAZORPAY',
                razorpayOrderId: orderId,
                status: payMode === 'PAY_AT_HOTEL' ? 'CREATED' : 'CREATED',
                amount: totalPayable,
                idempotencyKey: `idem_${bookingReference}`,
              },
            },
          },
          include: {
            hotelDetails: true,
            payment: true,
          },
        });
      });

      if (hotel.channelWebhookUrl) {
        this.dispatchChannelWebhook(hotel.channelWebhookUrl, hotel.channelApiKey, {
          event: 'BOOKING_CREATED',
          bookingReference: created.bookingReference,
          hotelId: hotel.id,
          roomTypeId: roomType.id,
          checkInDate: inDate.toISOString().slice(0, 10),
          checkOutDate: outDate.toISOString().slice(0, 10),
          numberOfRooms: roomsRequested,
          status: created.status,
        });
      }

      return this.mapBookingResponse(created);
    } finally {
      await this.redisService.releaseLock(lockKey, dto.guestEmail);
    }
  }

  async initiateCabBooking(dto: any, authUserId?: string) {
    // Look up matching active vehicle from PostgreSQL
    let vehicle: any = null;
    if (dto.cabVehicleId) {
      vehicle = await this.prisma.cabVehicle.findUnique({
        where: { id: dto.cabVehicleId },
      });
    }
    if (!vehicle && dto.cabCategoryId) {
      vehicle = await this.prisma.cabVehicle.findFirst({
        where: {
          status: 'ACTIVE',
          isActive: true,
          categoryName: { equals: String(dto.cabCategoryId).toUpperCase() },
        },
      });
    }

    const estimatedDistanceKm = this.cabsService.estimateDistanceKm(
      dto.sourceCity,
      dto.destinationCity || '',
      dto.tripType,
    );

    const ratePerKm = vehicle ? Number(vehicle.baseFarePerKm) : 13;
    const baseFare = vehicle
      ? Math.round(ratePerKm * estimatedDistanceKm)
      : Math.max(500, Number(dto.baseFare) || 2500);
    const tollTaxes = vehicle
      ? Number(vehicle.driverAllowance || 350)
      : Number(dto.tollTaxes || 350);

    let discountAmount = 0;
    if (dto.couponCode) {
      try {
        const verified = await this.couponsService.verifyCoupon({
          code: dto.couponCode,
          orderAmount: baseFare,
          category: 'CAB',
        });
        discountAmount = verified.discountAmount;
      } catch {
        discountAmount = 0;
      }
    }

    const gst = Math.round(baseFare * 0.05);
    const totalPayable = Math.max(0, baseFare + tollTaxes + gst - discountAmount);

    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const bookingReference = `MMT-CAB-${Date.now().toString().slice(-6)}-${randomSuffix}`;
    const validTripTypes = ['ONE_WAY', 'ROUND_TRIP', 'RENTAL', 'AIRPORT'];
    const tripType = validTripTypes.includes(String(dto.tripType).toUpperCase())
      ? (String(dto.tripType).toUpperCase() as any)
      : 'ONE_WAY';

    const pickupDt = dto.pickupDate ? new Date(dto.pickupDate) : new Date();
    const safePickupDt = Number.isNaN(pickupDt.getTime()) ? new Date() : pickupDt;

    const created = await this.prisma.$transaction(async (tx) => {
      const userId = await this.ensureUserId(tx, {
        userId: authUserId,
        name: dto.passengerName || 'Traveler',
        email: dto.passengerEmail,
        phone: dto.passengerPhone || '',
      });

      const orderId = `order_cab_${Date.now().toString().slice(-6)}${randomSuffix}`;

      return tx.booking.create({
        data: {
          bookingReference,
          userId,
          category: 'CAB',
          status: 'PAYMENT_PENDING',
          paymentMode: 'PAY_NOW',
          baseAmount: baseFare,
          taxesAndFees: gst,
          discountAmount,
          couponCode: dto.couponCode ? dto.couponCode.toUpperCase() : null,
          totalPayable,
          cabDetails: {
            create: {
              cabVehicleId: vehicle?.id || null,
              cabName: vehicle?.name || `${dto.cabCategoryId || 'Sedan'} Chauffeur Cab`,
              operatorId: vehicle?.operatorId || null,
              tripType,
              sourceCity: dto.sourceCity,
              destinationCity: dto.destinationCity || dto.sourceCity,
              pickupAddress: dto.pickupAddress || `${dto.sourceCity} Pickup`,
              dropAddress: dto.dropAddress || `${dto.destinationCity || dto.sourceCity} Drop`,
              pickupDateTime: safePickupDt,
              passengerName: dto.passengerName || 'Traveler',
              passengerPhone: dto.passengerPhone || '+91 00000 00000',
              passengerEmail: dto.passengerEmail || null,
              tollTaxes,
              driverName: vehicle?.driverName || 'Assigned Chauffeur',
              driverPhone: vehicle?.driverPhone || '',
              vehicleNumber: vehicle?.registrationNumber || 'Assigned Upon Confirmation',
              vehicleModel: vehicle?.modelExamples || 'AC Commercial Cab',
            },
          },
          payment: {
            create: {
              gateway: 'RAZORPAY',
              razorpayOrderId: orderId,
              status: 'CREATED',
              amount: totalPayable,
              idempotencyKey: `idem_${bookingReference}`,
            },
          },
        },
        include: {
          cabDetails: true,
          payment: true,
        },
      });
    });

    return this.mapBookingResponse(created);
  }

  async initiateBusBooking(dto: any, authUserId?: string) {
    const bus = await this.prisma.bus.findUnique({ where: { id: dto.busId } });
    if (!bus || bus.status !== 'ACTIVE') {
      throw new NotFoundException(`Active coach ${dto.busId} not found`);
    }

    const seatNumbers: string[] = Array.isArray(dto.seatNumbers) && dto.seatNumbers.length > 0
      ? dto.seatNumbers.map((s: any) => String(s))
      : [];

    if (seatNumbers.length === 0) {
      throw new BadRequestException('Please select at least 1 seat/berth.');
    }

    const travelDate = String(dto.travelDate || new Date().toISOString().split('T')[0]);
    const isRoundTrip = dto.tripType === 'ROUND_TRIP';
    const singleLegFare = Number(bus.fare) * seatNumbers.length;
    const baseAmount = isRoundTrip ? Math.round(singleLegFare * 1.9) : singleLegFare;
    const gst = Math.round(baseAmount * 0.05);
    const totalPayable = baseAmount + gst;

    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const bookingReference = `MMT-BUS-${Date.now().toString().slice(-6)}-${randomSuffix}`;
    const pnr = `WNDR${randomSuffix}BUS`;
    const returnPnr = isRoundTrip ? `RET-${randomSuffix}${Date.now().toString().slice(-2)}` : null;

    const created = await this.prisma.$transaction(async (tx) => {
      // Reserve seats atomically via unique constraint (busId, travelDate, seatNumber)
      try {
        await tx.busSeatReservation.createMany({
          data: seatNumbers.map((seatNo) => ({
            busId: bus.id,
            travelDate,
            seatNumber: seatNo,
            bookingReference,
            status: 'BOOKED',
          })),
        });
      } catch (err: any) {
        if (err?.code === 'P2002') {
          throw new ConflictException(
            'One or more selected berths were just booked by another passenger. Please choose different seats.',
          );
        }
        throw err;
      }

      await tx.bus.updateMany({
        where: {
          id: bus.id,
          availableSeats: { gte: seatNumbers.length },
        },
        data: {
          availableSeats: { decrement: seatNumbers.length },
        },
      });

      const userId = await this.ensureUserId(tx, {
        userId: authUserId,
        name: dto.passengerName || 'Traveler',
        email: dto.passengerEmail,
        phone: dto.passengerPhone || '',
      });

      const orderId = `order_bus_${Date.now().toString().slice(-6)}${randomSuffix}`;

      return tx.booking.create({
        data: {
          bookingReference,
          userId,
          category: 'BUS',
          status: 'PAYMENT_PENDING',
          paymentMode: 'PAY_NOW',
          baseAmount,
          taxesAndFees: gst,
          discountAmount: isRoundTrip ? Math.round(singleLegFare * 0.1) : 0,
          totalPayable,
          busDetails: {
            create: {
              busId: bus.id,
              operatorName: bus.operatorName,
              partnerId: bus.partnerId || null,
              busType: bus.busType,
              fromCity: bus.fromCity,
              toCity: bus.toCity,
              travelDate,
              returnDate: isRoundTrip ? String(dto.returnDate || '') : null,
              tripType: isRoundTrip ? 'ROUND_TRIP' : 'ONE_WAY',
              returnPnr,
              departureTime: bus.departureTime,
              arrivalTime: bus.arrivalTime,
              seatNumbers,
              boardingPoint: dto.boardingPoint || `${bus.fromCity} Main Hub`,
              droppingPoint: dto.droppingPoint || `${bus.toCity} Central Depot`,
              passengerName: dto.passengerName || 'Traveler',
              passengerEmail: dto.passengerEmail || '',
              passengerPhone: dto.passengerPhone || '',
              pnr,
            },
          },
          payment: {
            create: {
              gateway: 'RAZORPAY',
              razorpayOrderId: orderId,
              status: 'CREATED',
              amount: totalPayable,
              idempotencyKey: `idem_${bookingReference}`,
            },
          },
        },
        include: {
          busDetails: true,
          payment: true,
        },
      });
    });

    return this.mapBookingResponse(created);
  }

  async getBookingByReference(reference: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { bookingReference: reference },
      include: {
        hotelDetails: true,
        cabDetails: true,
        busDetails: true,
        payment: true,
      },
    });
    if (!booking) {
      throw new NotFoundException(`Booking reference ${reference} not found`);
    }
    return this.mapBookingResponse(booking);
  }

  async getBookingInvoice(reference: string) {
    const booking = await this.getBookingByReference(reference);
    const suffix = reference.replace(/[^0-9]/g, '').slice(-6) || '102938';

    const baseCost = booking.baseAmount || 0;
    const taxAmt = booking.taxesAndFees || 0;
    const halfTax = Math.round(taxAmt / 2);

    const serviceDescription =
      booking.category === 'HOTEL'
        ? 'Hotel & Short-Term Luxury Accommodation Services'
        : booking.category === 'BUS'
        ? 'Intercity Express Passenger Coach Transport Services'
        : 'Passenger Transport by Commercial Chauffeur Driven Cab';

    const sacCode = booking.category === 'HOTEL' ? '996311' : '996412';
    const taxRateHalf = booking.category === 'HOTEL' ? '9%' : '2.5%';

    return {
      invoiceNumber: `INV-2026-${suffix}`,
      invoiceDate: booking.createdAt,
      bookingReference: booking.bookingReference,
      category: booking.category,
      serviceDescription,
      sacCode,
      supplier: {
        legalName: 'WanderStay Travel Technologies Pvt Ltd',
        brandName: 'WanderStay',
        gstin: '07AAAAW9876P1Z4',
        pan: 'AAAAW9876P',
        cin: 'U63040DL2026PTC398201',
        address: 'Tower B, Cyber Greens, DLF Phase 3, Gurugram, Haryana 122002',
        state: 'Haryana (07)',
      },
      billedTo: {
        customerName: booking.leadGuestName || booking.passengerName || 'Verified Traveler',
        customerEmail: booking.leadGuestEmail || booking.passengerEmail || '',
        customerPhone: booking.leadGuestPhone || booking.passengerPhone || '',
        companyName: booking.gstinDetails?.companyName || null,
        gstin: booking.gstinDetails?.gstin || null,
        companyAddress: booking.gstinDetails?.companyAddress || null,
      },
      lineItems: [
        {
          description:
            booking.hotelName || booking.cabName || booking.busOperator || `${booking.category} Service`,
          sacCode,
          baseAmount: baseCost,
          cgstRate: taxRateHalf,
          cgstAmount: halfTax,
          sgstRate: taxRateHalf,
          sgstAmount: halfTax,
          insuranceAddon: booking.zeroCancellationFee || 0,
          discount: booking.discountAmount || 0,
          walletRedeemed: booking.walletCoinsRedeemed || 0,
          totalPayable: booking.totalPayable,
        },
      ],
      summary: {
        taxableAmount: baseCost,
        totalTax: taxAmt,
        netPayable: booking.totalPayable,
      },
      paymentStatus:
        booking.status === 'PAYMENT_PENDING' ? 'PAYMENT PENDING' : 'PAID / CONFIRMED',
      paymentMode: booking.paymentMode === 'PAY_AT_HOTEL' ? 'PAY AT PROPERTY' : 'RAZORPAY GATEWAY',
      authorizedSignatory: 'WanderStay Finance & Tax Compliance',
    };
  }

  async cancelBooking(reference: string, reason?: string, userId?: string, role?: string) {
    const existing = await this.prisma.booking.findUnique({
      where: { bookingReference: reference },
      include: { hotelDetails: true, busDetails: true, payment: true },
    });
    if (!existing) {
      throw new NotFoundException(`Booking reference ${reference} not found`);
    }

    if (userId && role !== 'ADMIN' && existing.userId !== userId) {
      throw new BadRequestException('You can only cancel your own reservations.');
    }

    if (existing.status === 'CANCELLED') {
      return {
        success: true,
        bookingReference: reference,
        status: 'CANCELLED',
        refundAmount: Number(existing.totalPayable),
        message: 'Booking was already cancelled.',
      };
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.booking.update({
        where: { id: existing.id },
        data: {
          status: 'CANCELLED',
          cancellationReason: reason || 'Customer requested online cancellation',
        },
      });

      if (existing.category === 'HOTEL' && existing.hotelDetails) {
        const roomsCount = existing.hotelDetails.numberOfRooms || 1;
        const cIn = new Date(existing.hotelDetails.checkInDate);
        const cOut = new Date(existing.hotelDetails.checkOutDate);
        const startUtc = Date.UTC(cIn.getUTCFullYear(), cIn.getUTCMonth(), cIn.getUTCDate());
        const endUtcRaw = Date.UTC(cOut.getUTCFullYear(), cOut.getUTCMonth(), cOut.getUTCDate());
        const endUtc = endUtcRaw > startUtc ? endUtcRaw : startUtc + 24 * 60 * 60 * 1000;

        for (let t = startUtc; t < Math.min(endUtc, startUtc + 60 * 24 * 60 * 60 * 1000); t += 24 * 60 * 60 * 1000) {
          const nightDate = new Date(t);
          const inv = await tx.roomInventory.findUnique({
            where: {
              roomTypeId_date: {
                roomTypeId: existing.hotelDetails.roomTypeId,
                date: nightDate,
              },
            },
          });
          if (inv) {
            const restoredAvail = Math.min(inv.totalRooms, inv.availableRooms + roomsCount);
            const restoredBooked = Math.max(0, inv.bookedRooms - roomsCount);
            await tx.roomInventory.update({
              where: { id: inv.id },
              data: {
                availableRooms: restoredAvail,
                bookedRooms: restoredBooked,
              },
            });
          }
        }
      }

      if (existing.category === 'BUS' && existing.busDetails) {
        await tx.busSeatReservation.deleteMany({
          where: { bookingReference: reference },
        });
        const count = Array.isArray(existing.busDetails.seatNumbers)
          ? existing.busDetails.seatNumbers.length
          : 1;
        await tx.bus.updateMany({
          where: { id: existing.busDetails.busId },
          data: { availableSeats: { increment: count } },
        });
      }

      if (existing.payment) {
        await tx.payment.update({
          where: { id: existing.payment.id },
          data: {
            status: 'REFUNDED',
            refundAmount: existing.totalPayable,
          },
        });
      }
    });

    if (existing.category === 'HOTEL' && existing.hotelDetails) {
      const hotel = await this.prisma.hotel.findUnique({
        where: { id: existing.hotelDetails.hotelId },
        select: { id: true, channelWebhookUrl: true, channelApiKey: true },
      });
      if (hotel?.channelWebhookUrl) {
        this.dispatchChannelWebhook(hotel.channelWebhookUrl, hotel.channelApiKey, {
          event: 'BOOKING_CANCELLED',
          bookingReference: reference,
          hotelId: hotel.id,
          roomTypeId: existing.hotelDetails.roomTypeId,
          checkInDate: new Date(existing.hotelDetails.checkInDate).toISOString().slice(0, 10),
          checkOutDate: new Date(existing.hotelDetails.checkOutDate).toISOString().slice(0, 10),
          numberOfRooms: existing.hotelDetails.numberOfRooms,
          status: 'CANCELLED',
        });
      }
    }

    return {
      success: true,
      bookingReference: reference,
      status: 'CANCELLED',
      refundAmount: Number(existing.totalPayable),
      message: 'Booking cancelled and refund initiated to original payment source.',
    };
  }

  private dispatchChannelWebhook(
    webhookUrl: string,
    apiKey: string | null | undefined,
    payload: Record<string, any>,
  ) {
    fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey ? { 'x-channel-api-key': apiKey } : {}),
      },
      body: JSON.stringify({
        ...payload,
        timestamp: new Date().toISOString(),
      }),
      signal: AbortSignal.timeout(5000),
    }).catch(() => {});
  }

  async listUserBookings(userId: string) {
    const list = await this.prisma.booking.findMany({
      where: { userId },
      include: {
        hotelDetails: true,
        cabDetails: true,
        busDetails: true,
        payment: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return list.map((b) => this.mapBookingResponse(b));
  }

  async listPartnerBookings(partnerId: string) {
    const list = await this.prisma.booking.findMany({
      where: {
        OR: [
          { hotelDetails: { partnerId } },
          { cabDetails: { operatorId: partnerId } },
          { busDetails: { partnerId } },
        ],
      },
      include: {
        hotelDetails: true,
        cabDetails: true,
        busDetails: true,
        payment: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return list.map((b) => this.mapBookingResponse(b));
  }

  async listAllBookings() {
    const list = await this.prisma.booking.findMany({
      include: {
        hotelDetails: true,
        cabDetails: true,
        busDetails: true,
        payment: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return list.map((b) => this.mapBookingResponse(b));
  }
}
