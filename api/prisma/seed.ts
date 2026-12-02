import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting WanderStay Database Seeding...');

  // 1. Seed Coupons
  console.log('Seeding coupons...');
  const coupons = [
    {
      code: 'MMTWELCOME',
      category: 'HOTEL',
      discountType: 'FLAT',
      flatDiscount: 2000,
      maxDiscount: 2000,
      minBookingValue: 5000,
      validTill: new Date('2026-12-31'),
      isActive: true,
      description: 'Flat ₹2,000 OFF on your first premium hotel stay reservation.',
    },
    {
      code: 'SUPERSTAY',
      category: 'HOTEL',
      discountType: 'PERCENTAGE',
      discountPercent: 15,
      maxDiscount: 3500,
      minBookingValue: 8000,
      validTill: new Date('2026-12-31'),
      isActive: true,
      description: '15% instant savings up to ₹3,500 on luxury villas & 5-star resorts.',
    },
    {
      code: 'WEEKENDSTAY',
      category: 'HOTEL',
      discountType: 'FLAT',
      flatDiscount: 1200,
      maxDiscount: 1200,
      minBookingValue: 4000,
      validTill: new Date('2026-12-31'),
      isActive: true,
      description: 'Save ₹1,200 on relaxing weekend hotel & resort getaways.',
    },
    {
      code: 'CABRUSH',
      category: 'CAB',
      discountType: 'FLAT',
      flatDiscount: 300,
      maxDiscount: 300,
      minBookingValue: 1500,
      validTill: new Date('2026-12-31'),
      isActive: true,
      description: 'Flat ₹300 OFF on outstation one-way and round-trip highway journeys.',
    },
  ];

  for (const coupon of coupons) {
    await prisma.coupon.upsert({
      where: { code: coupon.code },
      update: {},
      create: coupon,
    });
  }

  // 2. Seed Hotels & Room Inventory
  console.log('Seeding hotels and room inventory...');
  const hotelsSeed = [
    {
      name: 'Taj Fort Aguada Resort & Spa',
      slug: 'taj-fort-aguada-resort-spa-goa',
      starRating: 5,
      userRating: 4.8,
      reviewCount: 3420,
      propertyType: 'RESORT' as const,
      city: 'Goa',
      state: 'Goa',
      address: 'Sinquerim, Candolim, Goa 403515',
      latitude: 15.4925,
      longitude: 73.7738,
      checkInTime: '14:00',
      checkOutTime: '11:00',
      thumbnailUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&auto=format&fit=crop&q=80',
      images: [
        'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1200&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=1200&auto=format&fit=crop&q=80',
      ],
      rules: [
        'Valid Government Photo ID required at check-in (Aadhaar / Passport / DL).',
        'Check-in is from 2:00 PM; check-out is by 11:00 AM.',
      ],
      freeCancellationAvailable: true,
      breakfastAvailable: true,
      coupleFriendly: true,
      roomName: 'Deluxe Sea Facing Room with Balcony',
      roomDesc: 'Expansive oceanfront suite with private sit-out verandah overlooking the Arabian Sea.',
      roomPrice: 14500,
    },
    {
      name: 'The Himalayan Pine Retreat',
      slug: 'the-himalayan-pine-retreat-manali',
      starRating: 5,
      userRating: 4.7,
      reviewCount: 1180,
      propertyType: 'RESORT' as const,
      city: 'Manali',
      state: 'Himachal Pradesh',
      address: 'Log Huts Area, Old Manali, Himachal Pradesh 175131',
      latitude: 32.2432,
      longitude: 77.1892,
      checkInTime: '13:00',
      checkOutTime: '11:00',
      thumbnailUrl: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=800&auto=format&fit=crop&q=80',
      images: [
        'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=1200&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=1200&auto=format&fit=crop&q=80',
      ],
      rules: ['Heated rooms & bonfire lounge included.', 'Valid Photo ID required at check-in.'],
      freeCancellationAvailable: true,
      breakfastAvailable: true,
      coupleFriendly: true,
      roomName: 'Snow-View Cedar Chalet',
      roomDesc: 'Warm pine-clad suite with panoramic Dhauladhar mountain views.',
      roomPrice: 8900,
    },
    {
      name: 'Rambagh Heritage Haveli',
      slug: 'rambagh-heritage-haveli-jaipur',
      starRating: 5,
      userRating: 4.9,
      reviewCount: 2150,
      propertyType: 'HOTEL' as const,
      city: 'Jaipur',
      state: 'Rajasthan',
      address: 'Bhawani Singh Road, Rambagh, Jaipur 302005',
      latitude: 26.8982,
      longitude: 75.8081,
      checkInTime: '14:00',
      checkOutTime: '12:00',
      thumbnailUrl: 'https://images.unsplash.com/photo-1477587458883-47145ed94245?w=800&auto=format&fit=crop&q=80',
      images: [
        'https://images.unsplash.com/photo-1477587458883-47145ed94245?w=1200&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=1200&auto=format&fit=crop&q=80',
      ],
      rules: ['Heritage property etiquette applies.', 'Complimentary welcome drink on arrival.'],
      freeCancellationAvailable: true,
      breakfastAvailable: true,
      coupleFriendly: true,
      roomName: 'Royal Courtyard Suite',
      roomDesc: 'Hand-carved sandstone suite overlooking manicured royal gardens.',
      roomPrice: 12200,
    },
    {
      name: 'Lake Pichola Boutique Villa',
      slug: 'lake-pichola-boutique-villa-udaipur',
      starRating: 4,
      userRating: 4.6,
      reviewCount: 890,
      propertyType: 'VILLA' as const,
      city: 'Udaipur',
      state: 'Rajasthan',
      address: 'Pichola Ghat, Udaipur 313001',
      latitude: 24.5764,
      longitude: 73.6835,
      checkInTime: '14:00',
      checkOutTime: '11:00',
      thumbnailUrl: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?w=800&auto=format&fit=crop&q=80',
      images: [
        'https://images.unsplash.com/photo-1599661046289-e31897846e41?w=1200&auto=format&fit=crop&q=80',
      ],
      rules: ['Rooftop lake dining available until 11:00 PM.'],
      freeCancellationAvailable: true,
      breakfastAvailable: true,
      coupleFriendly: true,
      roomName: 'Lakefront Terrace Room',
      roomDesc: 'Serene boutique suite with private balcony facing Lake Pichola.',
      roomPrice: 7600,
    },
  ];

  for (const h of hotelsSeed) {
    const existing = await prisma.hotel.findUnique({ where: { slug: h.slug } });
    if (!existing) {
      const createdHotel = await prisma.hotel.create({
        data: {
          name: h.name,
          slug: h.slug,
          starRating: h.starRating,
          userRating: h.userRating,
          reviewCount: h.reviewCount,
          propertyType: h.propertyType,
          city: h.city,
          state: h.state,
          address: h.address,
          latitude: h.latitude,
          longitude: h.longitude,
          checkInTime: h.checkInTime,
          checkOutTime: h.checkOutTime,
          thumbnailUrl: h.thumbnailUrl,
          images: h.images,
          rules: h.rules,
          freeCancellationAvailable: h.freeCancellationAvailable,
          breakfastAvailable: h.breakfastAvailable,
        },
      });

      const rt = await prisma.roomType.create({
        data: {
          hotelId: createdHotel.id,
          name: h.roomName,
          description: h.roomDesc,
          maxAdults: 3,
          maxChildren: 1,
          maxOccupancy: 3,
          basePricePerNight: h.roomPrice,
          areaSqft: 450,
          bedType: 'King Size Bed',
          images: h.images,
          amenities: ['Free WiFi', 'Air Conditioning', 'Mini Bar', 'Balcony'],
          inclusions: ['Complimentary Breakfast', 'High-Speed WiFi', '24x7 Concierge'],
          totalInventory: 15,
          availableRooms: 15,
        },
      });

      await prisma.roomRatePlan.create({
        data: {
          roomTypeId: rt.id,
          name: 'Continental Plan (CP) – Room & Breakfast',
          priceMultiplier: 1.0,
          isRefundable: true,
          freeCancellationHours: 48,
        },
      });
    }
  }

  // 3. Seed Cab Categories & Commercial Vehicles
  console.log('Seeding cab fleet categories and vehicles...');
  const categories = [
    {
      code: 'hatchback',
      title: 'Hatchback',
      exampleModels: 'WagonR, Swift, Tiago or similar',
      seatCapacity: 4,
      luggageCapacity: 2,
      acAvailable: true,
      baseRatePerKm: 11,
    },
    {
      code: 'sedan',
      title: 'Sedan',
      exampleModels: 'Dzire, Etios, Aura or similar',
      seatCapacity: 4,
      luggageCapacity: 3,
      acAvailable: true,
      baseRatePerKm: 13,
    },
    {
      code: 'suv',
      title: 'SUV',
      exampleModels: 'Ertiga, Carens, Triber or similar',
      seatCapacity: 6,
      luggageCapacity: 4,
      acAvailable: true,
      baseRatePerKm: 17,
    },
    {
      code: 'crysta',
      title: 'Premium SUV (Innova Crysta)',
      exampleModels: 'Toyota Innova Crysta or Hycross',
      seatCapacity: 7,
      luggageCapacity: 5,
      acAvailable: true,
      baseRatePerKm: 21,
    },
  ];

  const categoryMap: Record<string, string> = {};
  for (const cat of categories) {
    const saved = await prisma.cabCategory.upsert({
      where: { code: cat.code },
      update: {},
      create: cat,
    });
    categoryMap[cat.code] = saved.id;
  }

  const vehicles = [
    {
      categoryId: categoryMap['sedan'],
      categoryName: 'SEDAN',
      name: 'Comfort AC Sedan',
      modelExamples: 'Maruti Dzire, Etios or similar',
      registrationNumber: 'DL 01 RT 4521',
      seatCapacity: 4,
      luggageCapacity: 3,
      ac: true,
      imageUrl: 'https://images.unsplash.com/photo-1550355291-bbee04a92027?w=600&auto=format&fit=crop&q=80',
      baseFarePerKm: 13,
      extraKmRate: 13,
      driverAllowance: 350,
      driverName: 'Rajesh Sharma',
      driverPhone: '+91 98110 44210',
      operatorName: 'WanderStay Verified Fleet',
    },
    {
      categoryId: categoryMap['suv'],
      categoryName: 'SUV',
      name: 'Family 6-Seater SUV',
      modelExamples: 'Maruti Ertiga, Kia Carens or similar',
      registrationNumber: 'DL 01 RT 7890',
      seatCapacity: 6,
      luggageCapacity: 4,
      ac: true,
      imageUrl: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=600&auto=format&fit=crop&q=80',
      baseFarePerKm: 17,
      extraKmRate: 17,
      driverAllowance: 400,
      driverName: 'Vikram Singh',
      driverPhone: '+91 98110 55320',
      operatorName: 'WanderStay Verified Fleet',
    },
    {
      categoryId: categoryMap['crysta'],
      categoryName: 'INNOVA CRYSTA',
      name: 'Toyota Innova Crysta',
      modelExamples: 'Innova Crysta Captain Seats',
      registrationNumber: 'DL 01 RT 9911',
      seatCapacity: 7,
      luggageCapacity: 5,
      ac: true,
      imageUrl: 'https://images.unsplash.com/photo-1563720223185-11003d516935?w=600&auto=format&fit=crop&q=80',
      baseFarePerKm: 21,
      extraKmRate: 21,
      driverAllowance: 500,
      driverName: 'Mahesh Yadav',
      driverPhone: '+91 98110 66430',
      operatorName: 'WanderStay Prime Chauffeurs',
    },
  ];

  for (const v of vehicles) {
    await prisma.cabVehicle.upsert({
      where: { registrationNumber: v.registrationNumber },
      update: {},
      create: v,
    });
  }

  // 4. Seed Intercity Buses
  console.log('Seeding intercity buses...');
  const existingBusCount = await prisma.bus.count();
  if (existingBusCount === 0) {
    await prisma.bus.createMany({
      data: [
        {
          operatorName: 'Zingbus Plus Electric & Luxury',
          busType: 'BharatBenz AC Sleeper (2+1)',
          fromCity: 'New Delhi',
          toCity: 'Manali',
          departureTime: '08:30 PM',
          arrivalTime: '07:30 AM',
          duration: '11h 00m',
          fare: 1250,
          originalFare: 1650,
          rating: 4.8,
          reviewCount: 642,
          totalSeats: 36,
          availableSeats: 36,
          amenities: ['Live GPS Tracking', 'Charging Point', 'Water Bottle', 'Blanket', 'CCTV'],
          boardingPoints: ['Kashmere Gate ISBT', 'Majnu Ka Tilla', 'Karnal Bypass'],
          droppingPoints: ['Manali Private Bus Stand', 'Mall Road'],
          registrationNumber: 'DL 01 AB 8812',
          status: 'ACTIVE',
        },
        {
          operatorName: 'IntrCity SmartBus Volvo',
          busType: 'Volvo 9600 Multi-Axle AC Semi-Sleeper',
          fromCity: 'New Delhi',
          toCity: 'Manali',
          departureTime: '09:45 PM',
          arrivalTime: '08:30 AM',
          duration: '10h 45m',
          fare: 1399,
          originalFare: 1799,
          rating: 4.7,
          reviewCount: 418,
          totalSeats: 40,
          availableSeats: 40,
          amenities: ['Washroom Onboard', 'Free WiFi', 'Charging Point', 'Live GPS Tracking'],
          boardingPoints: ['RK Ashram Marg', 'Majnu Ka Tilla'],
          droppingPoints: ['Manali Bus Terminus'],
          registrationNumber: 'DL 01 AB 9921',
          status: 'ACTIVE',
        },
        {
          operatorName: 'VRL Travels Express',
          busType: 'Scania Multi-Axle AC Sleeper',
          fromCity: 'Mumbai',
          toCity: 'Goa',
          departureTime: '07:30 PM',
          arrivalTime: '07:15 AM',
          duration: '11h 45m',
          fare: 1099,
          originalFare: 1450,
          rating: 4.6,
          reviewCount: 530,
          totalSeats: 36,
          availableSeats: 36,
          amenities: ['Reading Light', 'Charging Point', 'Blanket', 'Live GPS Tracking'],
          boardingPoints: ['Borivali East', 'Dadar East', 'Vashi Plaza'],
          droppingPoints: ['Mapusa', 'Panjim Bus Stand', 'Madgaon'],
          registrationNumber: 'MH 02 CD 5510',
          status: 'ACTIVE',
        },
        {
          operatorName: 'KSRTC Swift Airavat Club',
          busType: 'Volvo Multi-Axle AC Sleeper (2+1)',
          fromCity: 'Bengaluru',
          toCity: 'Hyderabad',
          departureTime: '10:00 PM',
          arrivalTime: '06:45 AM',
          duration: '8h 45m',
          fare: 890,
          originalFare: 1150,
          rating: 4.8,
          reviewCount: 790,
          totalSeats: 36,
          availableSeats: 36,
          amenities: ['Live GPS Tracking', 'Water Bottle', 'Charging Point', 'Blanket'],
          boardingPoints: ['Majestic Bus Stand', 'Hebbal Ring Road'],
          droppingPoints: ['Gachibowli', 'MGBS Hyderabad'],
          registrationNumber: 'KA 01 EF 3319',
          status: 'ACTIVE',
        },
        {
          operatorName: 'NeuGo Electric Coach',
          busType: 'Electric AC Seater (2+2)',
          fromCity: 'New Delhi',
          toCity: 'Jaipur',
          departureTime: '06:30 AM',
          arrivalTime: '11:30 AM',
          duration: '5h 00m',
          fare: 550,
          originalFare: 750,
          rating: 4.9,
          reviewCount: 910,
          totalSeats: 40,
          availableSeats: 40,
          amenities: ['Zero Emission Electric', 'Free WiFi', 'Charging Point', 'Live GPS Tracking'],
          boardingPoints: ['Kashmere Gate', 'Dhaula Kuan', 'IFFCO Chowk Gurugram'],
          droppingPoints: ['Sindhi Camp Jaipur', 'Narayan Singh Circle'],
          registrationNumber: 'DL 01 EV 2026',
          status: 'ACTIVE',
        },
      ],
    });
  }

  console.log('✅ WanderStay Database Seeding Complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
