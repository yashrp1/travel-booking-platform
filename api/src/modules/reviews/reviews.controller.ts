import { Controller, Get, Post, Body, Param, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ReviewsService } from './reviews.service';
import { SubmitReviewDto } from './dto/submit-review.dto';
import { OptionalJwtAuthGuard } from '../../common/auth/auth.guard';

@ApiTags('Reviews')
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get('hotel/:hotelId')
  @ApiOperation({ summary: 'Get verified traveller reviews for a hotel property' })
  getHotelReviews(@Param('hotelId') hotelId: string) {
    return this.reviewsService.getReviewsByHotelId(hotelId);
  }

  @Post('submit')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Submit a verified guest review with ratings and comments' })
  submitReview(@Req() req: any, @Body() dto: SubmitReviewDto) {
    return this.reviewsService.submitReview(dto, req.user?.sub);
  }
}
