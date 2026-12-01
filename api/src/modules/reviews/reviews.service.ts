import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { SubmitReviewDto } from './dto/submit-review.dto';

export interface HotelReview {
  id: string;
  hotelId: string;
  bookingReference: string;
  authorName: string;
  guestName: string;
  rating: number;
  title: string;
  comment: string;
  travellerType: string;
  cleanlinessRating: number;
  serviceRating: number;
  locationRating: number;
  verifiedStay: boolean;
  photos: string[];
  createdAt: string;
}

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  private mapDbReview(r: any): HotelReview {
    const author =
      r.authorName ||
      (r.user ? `${r.user.firstName}${r.user.lastName ? ' ' + r.user.lastName : ''}` : 'Verified Guest');
    return {
      id: r.id,
      hotelId: r.hotelId,
      bookingReference: r.bookingReference || '',
      authorName: author,
      guestName: author,
      rating: r.rating,
      title: r.title || 'Great Stay',
      comment: r.comment,
      travellerType: r.travellerType || 'Couple',
      cleanlinessRating: r.cleanlinessRating ?? r.rating,
      serviceRating: r.serviceRating ?? r.rating,
      locationRating: r.locationRating ?? r.rating,
      verifiedStay: r.verifiedBooking ?? true,
      photos: Array.isArray(r.photos) ? r.photos : [],
      createdAt: r.createdAt ? r.createdAt.toISOString() : new Date().toISOString(),
    };
  }

  async getReviewsByHotelId(hotelId: string) {
    const list = await this.prisma.review.findMany({
      where: { hotelId },
      include: { user: { select: { firstName: true, lastName: true } } },
      orderBy: { createdAt: 'desc' },
    });

    const mapped = list.map((r) => this.mapDbReview(r));
    const count = mapped.length;
    const avg = (fn: (r: HotelReview) => number) =>
      count ? Number((mapped.reduce((acc, r) => acc + fn(r), 0) / count).toFixed(1)) : 0;

    return {
      hotelId,
      totalReviews: count,
      averageRating: avg((r) => r.rating),
      cleanlinessAvg: avg((r) => r.cleanlinessRating),
      serviceAvg: avg((r) => r.serviceRating),
      locationAvg: avg((r) => r.locationRating),
      reviews: mapped,
    };
  }

  async submitReview(dto: SubmitReviewDto, authenticatedUserId?: string) {
    if (dto.rating < 1 || dto.rating > 5) {
      throw new BadRequestException('Rating must be between 1 and 5 stars');
    }

    const hotel = await this.prisma.hotel.findUnique({ where: { id: dto.hotelId } });
    if (!hotel) {
      throw new NotFoundException(`Hotel with ID ${dto.hotelId} not found`);
    }

    const created = await this.prisma.$transaction(async (tx) => {
      let userId = authenticatedUserId;
      if (!userId) {
        const cleanAuthor = (dto.authorName || 'Verified Traveller').trim();
        const [firstName, ...rest] = cleanAuthor.split(' ');
        const guestPhone = `+910000${Date.now().toString().slice(-6)}`;
        const user = await tx.user.create({
          data: {
            phoneNumber: guestPhone,
            firstName: firstName || 'Verified',
            lastName: rest.join(' ') || 'Guest',
            role: 'CUSTOMER',
            isVerified: false,
          },
        });
        userId = user.id;
      }

      let verifiedBooking = false;
      if (dto.bookingReference) {
        const booking = await tx.booking.findUnique({
          where: { bookingReference: dto.bookingReference },
          include: { hotelDetails: true },
        });
        if (booking && booking.hotelDetails?.hotelId === dto.hotelId) {
          verifiedBooking = true;
        }
      }

      const newReview = await tx.review.create({
        data: {
          hotelId: dto.hotelId,
          userId,
          bookingReference: dto.bookingReference || null,
          authorName: dto.authorName || 'Verified Traveller',
          rating: Math.round(dto.rating),
          cleanlinessRating: Number(dto.cleanlinessRating ?? dto.rating),
          serviceRating: Number(dto.serviceRating ?? dto.rating),
          locationRating: Number(dto.locationRating ?? dto.rating),
          travellerType: dto.travellerType || 'Couple',
          title: dto.title,
          comment: dto.comment,
          photos: dto.photos || [],
          verifiedBooking,
        },
      });

      const stats = await tx.review.aggregate({
        where: { hotelId: dto.hotelId },
        _avg: { rating: true },
        _count: { id: true },
      });

      await tx.hotel.update({
        where: { id: dto.hotelId },
        data: {
          userRating: stats._avg.rating ? Number(stats._avg.rating.toFixed(1)) : dto.rating,
          reviewCount: stats._count.id,
        },
      });

      return newReview;
    });

    return {
      success: true,
      message: 'Review successfully submitted and saved!',
      review: this.mapDbReview(created),
    };
  }
}
