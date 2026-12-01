import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Query,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { SendOtpDto, VerifyOtpDto, LoginDto, RegisterDto } from './dto/auth.dto';
import { JwtAuthGuard, OptionalJwtAuthGuard } from '../../common/auth/auth.guard';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('send-otp')
  @ApiOperation({ summary: 'Send 6-digit OTP to mobile phone for guest login/register' })
  async sendOtp(@Body() dto: SendOtpDto) {
    return this.authService.sendOtp(dto);
  }

  @Post('verify-otp')
  @ApiOperation({ summary: 'Verify 6-digit OTP and issue customer JWT token & profile' })
  async verifyOtp(@Body() dto: VerifyOtpDto) {
    return this.authService.verifyOtp(dto);
  }

  @Post('login')
  @ApiOperation({ summary: 'Customer login with email and password' })
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Post('register')
  @ApiOperation({ summary: 'Customer register new account with email and password' })
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get authenticated customer privilege profile and loyalty coins' })
  async getProfile(@Req() req: any, @Query('identifier') identifier?: string) {
    return this.authService.getProfile(req.user?.sub || identifier);
  }

  @Get('user/profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get authenticated user profile alias' })
  async getUserProfile(@Req() req: any, @Query('identifier') identifier?: string) {
    return this.authService.getProfile(req.user?.sub || identifier);
  }

  @Get('travelers')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List saved co-traveler profiles for authenticated user' })
  async getSavedTravelers(@Req() req: any) {
    return this.authService.getSavedTravelers(req.user.sub);
  }

  @Post('travelers')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create or update a saved co-traveler profile' })
  async saveTraveler(@Req() req: any, @Body() body: any) {
    return this.authService.saveTraveler(req.user.sub, body);
  }

  @Delete('travelers/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a saved co-traveler profile' })
  async deleteTraveler(@Req() req: any, @Param('id') id: string) {
    return this.authService.deleteSavedTraveler(req.user.sub, id);
  }

  @Post('support/tickets')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Submit a persisted customer support ticket' })
  async createSupportTicket(@Req() req: any, @Body() body: any) {
    return this.authService.createSupportTicket(body, req.user?.sub);
  }
}
