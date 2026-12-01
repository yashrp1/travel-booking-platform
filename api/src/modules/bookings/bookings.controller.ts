import { Controller, Post, Get, Body, Param, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { BookingsService } from './bookings.service';
import { InitiateHotelBookingDto } from './dto/initiate-booking.dto';
import { InitiateCabBookingDto } from './dto/initiate-cab-booking.dto';
import { JwtAuthGuard, OptionalJwtAuthGuard } from '../../common/auth/auth.guard';

@ApiTags('Bookings')
@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post('hotels/initiate')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Initiate hotel reservation and obtain Razorpay order' })
  async initiateHotelBooking(@Req() req: any, @Body() dto: InitiateHotelBookingDto) {
    return this.bookingsService.initiateHotelBooking(dto, req.user?.sub);
  }

  @Post('cabs/initiate')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Initiate cab reservation and obtain driver assignment' })
  async initiateCabBooking(@Req() req: any, @Body() dto: InitiateCabBookingDto) {
    return this.bookingsService.initiateCabBooking(dto, req.user?.sub);
  }

  @Post('buses/initiate')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Initiate bus reservation and obtain reserved seats & order' })
  async initiateBusBooking(@Req() req: any, @Body() dto: any) {
    return this.bookingsService.initiateBusBooking(dto, req.user?.sub);
  }

  @Get('my-bookings')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List authenticated customer trip reservations' })
  async getMyBookings(@Req() req: any) {
    if (req.user.role === 'ADMIN') {
      return this.bookingsService.listAllBookings();
    }
    if (req.user.role === 'PARTNER' || req.user.role === 'OPERATOR') {
      return this.bookingsService.listPartnerBookings(req.user.sub);
    }
    return this.bookingsService.listUserBookings(req.user.sub);
  }

  @Get(':reference/invoice')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Generate formal GST tax invoice for a booking' })
  async getInvoice(@Param('reference') reference: string) {
    return this.bookingsService.getBookingInvoice(reference);
  }

  @Get(':reference')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Lookup booking voucher details by reference ID' })
  async getBooking(@Param('reference') reference: string) {
    return this.bookingsService.getBookingByReference(reference);
  }

  @Post(':reference/cancel')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Cancel booking and trigger automated refund' })
  async cancelBooking(
    @Req() req: any,
    @Param('reference') reference: string,
    @Body('reason') reason?: string,
  ) {
    return this.bookingsService.cancelBooking(
      reference,
      reason,
      req.user?.sub,
      req.user?.role,
    );
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List authenticated customer trip reservations' })
  async listBookings(@Req() req: any) {
    if (req.user.role === 'ADMIN') {
      return this.bookingsService.listAllBookings();
    }
    if (req.user.role === 'PARTNER' || req.user.role === 'OPERATOR') {
      return this.bookingsService.listPartnerBookings(req.user.sub);
    }
    return this.bookingsService.listUserBookings(req.user.sub);
  }
}
