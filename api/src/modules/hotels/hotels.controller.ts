import { Controller, Get, Post, Body, Param, Query, Headers, Res } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import type { Response } from 'express';
import { HotelsService } from './hotels.service';
import { HotelSearchDto } from './dto/hotel-search.dto';

@ApiTags('Hotels')
@Controller('hotels')
export class HotelsController {
  constructor(private readonly hotelsService: HotelsService) {}

  @Get('destinations')
  @ApiOperation({ summary: 'Search destinations and popular Indian cities' })
  async getDestinations(@Query('query') query?: string) {
    return this.hotelsService.searchDestinations(query || '');
  }

  @Get('search')
  @ApiOperation({ summary: 'Search hotels via query params' })
  async searchHotelsGet(@Query() query: any) {
    return this.hotelsService.searchHotels({
      destination: query.destination || '',
      checkInDate: query.checkInDate || '',
      checkOutDate: query.checkOutDate || '',
      maxPrice: query.maxPrice ? Number(query.maxPrice) : undefined,
    });
  }

  @Post('search')
  @ApiOperation({ summary: 'Search hotels with date range, guests, and filters' })
  async searchHotels(@Body() dto: HotelSearchDto) {
    return this.hotelsService.searchHotels(dto);
  }

  @Get(':id/inventory')
  @ApiOperation({ summary: 'Get per-date room inventory calendar & channel sync config' })
  async getInventory(
    @Param('id') id: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.hotelsService.getHotelInventory(id, from, to);
  }

  @Post(':id/inventory')
  @ApiOperation({ summary: 'Update per-date room inventory, pricing, or channel sync URLs' })
  async updateInventory(@Param('id') id: string, @Body() body: any) {
    return this.hotelsService.updateHotelInventory(id, body);
  }

  @Post(':id/channel-manager/ari')
  @ApiOperation({ summary: 'Inbound Channel Manager ARI webhook (rate & inventory push)' })
  async channelManagerAri(
    @Param('id') id: string,
    @Headers('x-channel-api-key') apiKey: string,
    @Body() body: any,
  ) {
    return this.hotelsService.handleChannelManagerAri(id, apiKey || body?.apiKey || '', body);
  }

  @Get(':id/ical.ics')
  @ApiOperation({ summary: 'Export property availability & bookings as RFC 5545 iCal (.ics)' })
  async exportIcal(@Param('id') id: string, @Res() res: Response) {
    const ics = await this.hotelsService.generateHotelIcal(id);
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${id}.ics"`);
    res.send(ics);
  }

  @Post(':id/ical/sync')
  @ApiOperation({ summary: 'Sync external Airbnb/Booking.com iCal (.ics) feed into RoomInventory' })
  async syncIcal(@Param('id') id: string, @Body() body: { icalImportUrl?: string }) {
    return this.hotelsService.syncHotelIcal(id, body?.icalImportUrl);
  }

  @Get(':id/rooms')
  @ApiOperation({ summary: 'Get available room rate plans for property' })
  async getRooms(@Param('id') id: string) {
    return this.hotelsService.getRooms(id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get hotel overview, images, and ratings' })
  async getHotel(
    @Param('id') id: string,
    @Query('checkIn') checkIn?: string,
    @Query('checkOut') checkOut?: string,
  ) {
    return this.hotelsService.getHotelById(id, checkIn, checkOut);
  }
}
