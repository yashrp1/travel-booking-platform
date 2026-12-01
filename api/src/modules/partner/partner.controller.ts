import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PartnerService } from './partner.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdateRatesDto } from './dto/update-rates.dto';
import { RegisterPartnerDto, LoginPartnerDto, UpdatePartnerServicesDto } from './dto/partner-auth.dto';
import { JwtAuthGuard, RolesGuard, Roles } from '../../common/auth/auth.guard';

@ApiTags('Partner')
@Controller('partner')
export class PartnerController {
  constructor(private readonly partnerService: PartnerService) {}

  private resolvePartnerId(req: any, queryPartnerId?: string): string {
    if (req.user?.role === 'ADMIN' && queryPartnerId) {
      return queryPartnerId;
    }
    return req.user.sub;
  }

  @Post('auth/register')
  async register(@Body() dto: RegisterPartnerDto) {
    return this.partnerService.register(dto);
  }

  @Post('auth/login')
  async login(@Body() dto: LoginPartnerDto) {
    return this.partnerService.login(dto);
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PARTNER', 'ADMIN')
  @ApiBearerAuth()
  async getProfile(@Req() req: any, @Query('partnerId') partnerId?: string) {
    const profile = await this.partnerService.getProfile(this.resolvePartnerId(req, partnerId));
    return {
      success: true,
      partner: profile,
    };
  }

  @Patch('services')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PARTNER', 'ADMIN')
  @ApiBearerAuth()
  async updateServices(
    @Req() req: any,
    @Query('partnerId') partnerId: string | undefined,
    @Body() dto: UpdatePartnerServicesDto,
  ) {
    return this.partnerService.updateServices(this.resolvePartnerId(req, partnerId), dto.services as any);
  }

  @Get('overview')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PARTNER', 'ADMIN')
  @ApiBearerAuth()
  async getOverview(@Req() req: any, @Query('partnerId') partnerId?: string) {
    const overview = await this.partnerService.getPartnerOverview(this.resolvePartnerId(req, partnerId));
    return {
      success: true,
      data: overview,
    };
  }

  @Post('properties')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PARTNER', 'ADMIN')
  @ApiBearerAuth()
  async createProperty(
    @Req() req: any,
    @Body() dto: CreatePropertyDto,
    @Query('partnerId') partnerId?: string,
  ) {
    const property = await this.partnerService.createProperty(dto, this.resolvePartnerId(req, partnerId));
    return {
      success: true,
      data: property,
      message: 'Property submitted successfully and queued for Super Admin quality inspection.',
    };
  }

  @Get('properties')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PARTNER', 'ADMIN')
  @ApiBearerAuth()
  async getProperties(@Req() req: any, @Query('partnerId') partnerId?: string) {
    const properties = await this.partnerService.getProperties(this.resolvePartnerId(req, partnerId));
    return {
      success: true,
      data: properties,
      count: properties.length,
    };
  }

  @Put('properties/:id/rates')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PARTNER', 'ADMIN')
  @ApiBearerAuth()
  async updateRates(@Req() req: any, @Param('id') id: string, @Body() dto: UpdateRatesDto) {
    const updated = await this.partnerService.updateRates(id, dto, req.user.sub, req.user.role);
    return {
      success: true,
      data: updated,
      message: 'Property rates updated successfully.',
    };
  }

  @Post('vehicles')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PARTNER', 'OPERATOR', 'ADMIN')
  @ApiBearerAuth()
  async createVehicle(
    @Req() req: any,
    @Body() payload: any,
    @Query('partnerId') partnerId?: string,
  ) {
    const vehicle = await this.partnerService.createVehicle(payload, this.resolvePartnerId(req, partnerId));
    return {
      success: true,
      data: vehicle,
      message: 'Vehicle submitted successfully and queued for Super Admin transport compliance inspection.',
    };
  }

  @Get('vehicles')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PARTNER', 'OPERATOR', 'ADMIN')
  @ApiBearerAuth()
  async getVehicles(@Req() req: any, @Query('partnerId') partnerId?: string) {
    const vehicles = await this.partnerService.getVehicles(this.resolvePartnerId(req, partnerId));
    return {
      success: true,
      data: vehicles,
      count: vehicles.length,
    };
  }

  @Post('buses')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PARTNER', 'ADMIN')
  @ApiBearerAuth()
  async createBus(
    @Req() req: any,
    @Body() payload: any,
    @Query('partnerId') partnerId?: string,
  ) {
    const bus = await this.partnerService.createBus(payload, this.resolvePartnerId(req, partnerId));
    return {
      success: true,
      data: bus,
      message: 'Bus departure route listed successfully and live for guest reservations.',
    };
  }

  @Get('buses')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PARTNER', 'ADMIN')
  @ApiBearerAuth()
  async getBuses(@Req() req: any, @Query('partnerId') partnerId?: string) {
    const buses = await this.partnerService.getBuses(this.resolvePartnerId(req, partnerId));
    return {
      success: true,
      data: buses,
      count: buses.length,
    };
  }

  @Get('bookings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PARTNER', 'ADMIN')
  @ApiBearerAuth()
  async getPartnerBookings(@Req() req: any, @Query('partnerId') partnerId?: string) {
    const bookings = await this.partnerService.getPartnerBookings(this.resolvePartnerId(req, partnerId));
    return {
      success: true,
      data: bookings,
      count: bookings.length,
    };
  }
}
