import { Module } from '@nestjs/common';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { CouponsModule } from '../coupons/coupons.module';
import { CabsModule } from '../cabs/cabs.module';

@Module({
  imports: [CouponsModule, CabsModule],
  controllers: [BookingsController],
  providers: [BookingsService],
  exports: [BookingsService],
})
export class BookingsModule {}
