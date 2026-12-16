import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ServicesService } from './services.service';
import {
  JwtAuthGuard,
  OptionalJwtAuthGuard,
  RolesGuard,
  Roles,
} from '../../common/auth/auth.guard';

@ApiTags('Services')
@Controller('services')
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  @Get('categories')
  @ApiOperation({ summary: 'List active dynamic service categories' })
  getActiveCategories() {
    return this.servicesService.getActiveCategories();
  }

  @Get('admin/categories')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List all service categories for Super Admin' })
  getAllCategories() {
    return this.servicesService.getAllCategories();
  }

  @Post('categories')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new dynamic service category' })
  createCategory(@Body() body: any) {
    return this.servicesService.createCategory(body);
  }

  @Patch('categories/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a service category' })
  updateCategory(@Param('id') id: string, @Body() body: any) {
    return this.servicesService.updateCategory(id, body);
  }

  @Delete('categories/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a service category' })
  deleteCategory(@Param('id') id: string) {
    return this.servicesService.deleteCategory(id);
  }

  @Get('items')
  @ApiOperation({ summary: 'List active service items by category slug and city' })
  getItems(@Query('category') category?: string, @Query('city') city?: string) {
    return this.servicesService.getItemsByCategory(category, city);
  }

  @Post('items')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'PARTNER', 'OPERATOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new service item (Movie, Event, Adventure, Package, etc.)' })
  createItem(@Body() body: any) {
    return this.servicesService.createItem(body);
  }

  @Patch('items/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'PARTNER', 'OPERATOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a service item' })
  updateItem(@Param('id') id: string, @Body() body: any) {
    return this.servicesService.updateItem(id, body);
  }

  @Delete('items/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a service item' })
  deleteItem(@Param('id') id: string) {
    return this.servicesService.deleteItem(id);
  }

  @Post('bookings')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Create a booking for any dynamic service item' })
  createBooking(@Req() req: any, @Body() body: any) {
    return this.servicesService.createBooking(body, req.user?.sub);
  }

  @Get('bookings/my')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List authenticated user service bookings' })
  getMyBookings(@Req() req: any) {
    return this.servicesService.getMyBookings(req.user.sub);
  }
}

