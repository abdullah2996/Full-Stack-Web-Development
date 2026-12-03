import { Controller, Get, Post, Body, Query, Req } from '@nestjs/common';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { ListReviewsQueryDto } from './dto/list-reviews-query.dto';
import { Public } from '../common/public.decorator';
import { Roles } from '../common/roles.decorator';
import { Role } from '../common/roles';
import { AuthenticatedRequest } from '../common/http-request';

@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  // GET /reviews  or  GET /reviews?productId=1   (anyone)
  @Public()
  @Get()
  findAll(@Query() query: ListReviewsQueryDto) {
    return this.reviewsService.findAll(query.productId);
  }

  // GET /reviews/summary   (anyone)
  @Public()
  @Get('summary')
  summary() {
    return this.reviewsService.summary();
  }

  // POST /reviews - customer only, the name comes from the login
  @Roles(Role.CUSTOMER)
  @Post()
  create(@Body() body: CreateReviewDto, @Req() req: AuthenticatedRequest) {
    return this.reviewsService.create(body, req.currentUser);
  }
}
