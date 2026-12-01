import { Controller, Get, Post, Body, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { OperatorService } from './operator.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { JwtAuthGuard, RolesGuard, Roles } from '../../common/auth/auth.guard';

@ApiTags('Operator')
@Controller('operator')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('OPERATOR', 'PARTNER', 'ADMIN')
@ApiBearerAuth()
export class OperatorController {
  constructor(private readonly operatorService: OperatorService) {}

  private resolveOperatorId(req: any, queryOperatorId?: string): string {
    if (req.user?.role === 'ADMIN' && queryOperatorId) {
      return queryOperatorId;
    }
    return req.user.sub;
  }

  @Post('vehicles')
  async createVehicle(@Req() req: any, @Body() dto: CreateVehicleDto) {
    const operatorId = this.resolveOperatorId(req, dto.operatorId);
    const vehicle = await this.operatorService.createVehicle({ ...dto, operatorId });
    return {
      success: true,
      data: vehicle,
      message: 'Vehicle submitted successfully and queued for Super Admin quality inspection.',
    };
  }

  @Get('vehicles')
  async getVehicles(@Req() req: any, @Query('operatorId') operatorId?: string) {
    const vehicles = await this.operatorService.getVehicles(this.resolveOperatorId(req, operatorId));
    return {
      success: true,
      data: vehicles,
      count: vehicles.length,
    };
  }

  @Get('trips')
  async getTrips(@Req() req: any, @Query('operatorId') operatorId?: string) {
    const trips = await this.operatorService.getOperatorTrips(this.resolveOperatorId(req, operatorId));
    return {
      success: true,
      data: trips,
      count: trips.length,
    };
  }
}
