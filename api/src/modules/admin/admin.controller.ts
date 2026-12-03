import { Controller, Post, Get, Patch, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { AdminLoginDto } from './dto/admin-login.dto';
import { ApprovalDecisionDto } from './dto/approval-decision.dto';
import { JwtAuthGuard, RolesGuard, Roles } from '../../common/auth/auth.guard';

@ApiTags('Admin')
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Post('auth/login')
  async login(@Body() dto: AdminLoginDto) {
    return this.adminService.login(dto);
  }

  @Get('overview')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  async getOverview() {
    const overview = await this.adminService.getOverview();
    return {
      success: true,
      data: overview,
    };
  }

  @Get('approvals/pending')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  async getPendingApprovals() {
    const approvals = await this.adminService.getPendingApprovals();
    return {
      success: true,
      data: approvals,
    };
  }

  @Post('approvals/decision')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  async processApprovalDecision(@Body() dto: ApprovalDecisionDto) {
    return this.adminService.processApprovalDecision(dto);
  }

  @Get('properties')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  async getAllProperties() {
    const properties = await this.adminService.getAllProperties();
    return {
      success: true,
      data: properties,
      count: properties.length,
    };
  }

  @Post('properties/:id/toggle')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  async togglePropertyStatus(@Param('id') id: string) {
    const property = await this.adminService.togglePropertyStatus(id);
    return {
      success: true,
      data: property,
      message: `Property status updated to ${property.status}`,
    };
  }

  @Get('vehicles')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  async getAllVehicles() {
    const vehicles = await this.adminService.getAllVehicles();
    return {
      success: true,
      data: vehicles,
      count: vehicles.length,
    };
  }

  @Post('vehicles/:id/toggle')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  async toggleVehicleStatus(@Param('id') id: string) {
    const vehicle = await this.adminService.toggleVehicleStatus(id);
    return {
      success: true,
      data: vehicle,
      message: `Vehicle status updated to ${vehicle.status}`,
    };
  }

  @Get('buses')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  async getAllBuses() {
    const buses = await this.adminService.getAllBuses();
    return {
      success: true,
      data: buses,
      count: buses.length,
    };
  }

  @Post('buses')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  async createBus(@Body() dto: any) {
    const bus = await this.adminService.createBus(dto);
    return {
      success: true,
      data: bus,
      message: `New bus route "${bus.operatorName} (${bus.fromCity} ➔ ${bus.toCity})" added successfully!`,
    };
  }

  @Post('buses/:id/toggle')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  async toggleBusStatus(@Param('id') id: string) {
    const bus = await this.adminService.toggleBusStatus(id);
    return {
      success: true,
      data: bus,
      message: `Bus service status updated to ${bus.status}`,
    };
  }

  @Delete('buses/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  async deleteBus(@Param('id') id: string) {
    const removed = await this.adminService.deleteBus(id);
    return {
      success: true,
      data: removed,
      message: `Bus route "${removed.operatorName}" has been removed.`,
    };
  }

  @Get('bookings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  async getAllBookings() {
    const bookings = await this.adminService.getAllBookings();
    return {
      success: true,
      data: bookings,
      count: bookings.length,
    };
  }

  @Get('coupons')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  async getAllCoupons() {
    const coupons = await this.adminService.getAllCoupons();
    return {
      success: true,
      data: coupons,
      count: coupons.length,
    };
  }

  @Post('coupons')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  async createCoupon(@Body() dto: any) {
    const coupon = await this.adminService.createCoupon(dto);
    return {
      success: true,
      data: coupon,
      message: `Promotional coupon "${coupon.code}" created successfully.`,
    };
  }

  @Get('site-config/public')
  async getPublicSiteConfig() {
    const config = await this.adminService.getSiteConfig();
    return {
      success: true,
      data: config,
    };
  }

  @Get('site-config')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  async getAdminSiteConfig() {
    const config = await this.adminService.getSiteConfig();
    return {
      success: true,
      data: config,
    };
  }

  @Patch('site-config')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  async updateAdminSiteConfig(@Body() dto: any) {
    const config = await this.adminService.updateSiteConfig(dto);
    return {
      success: true,
      data: config,
      message: 'Website controls & visibility settings published live.',
    };
  }

  @Get('tickets')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  async getSupportTickets() {
    const tickets = await this.adminService.getSupportTickets();
    return {
      success: true,
      data: tickets,
    };
  }

  @Patch('tickets/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  async updateTicketStatus(@Param('id') id: string, @Body() body: { status: string }) {
    const updated = await this.adminService.updateSupportTicketStatus(id, body.status);
    return {
      success: true,
      data: updated,
      message: `Ticket ${updated.ticketNumber} updated to ${updated.status}.`,
    };
  }

  @Patch('properties/:id/image')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  async updatePropertyImage(@Param('id') id: string, @Body() body: { imageUrl: string }) {
    const updated = await this.adminService.updatePropertyImage(id, body.imageUrl);
    return {
      success: true,
      data: updated,
      message: `Updated thumbnail image for ${updated.name}.`,
    };
  }

  @Patch('vehicles/:id/image')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  async updateVehicleImage(@Param('id') id: string, @Body() body: { imageUrl: string }) {
    const updated = await this.adminService.updateVehicleImage(id, body.imageUrl);
    return {
      success: true,
      data: updated,
      message: `Updated vehicle image for ${updated.name}.`,
    };
  }
}
