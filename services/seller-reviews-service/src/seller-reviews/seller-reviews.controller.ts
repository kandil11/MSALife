import {
  Body, Controller, Delete, Get, Headers, Param, Patch, Post, Query, Req, UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { CreateSellerReviewDto } from './dto/create-seller-review.dto';
import { UpdateSellerReviewDto } from './dto/update-seller-review.dto';
import { SellerReviewsService } from './seller-reviews.service';

type StudentRequest = Request & { user: { sub: string; name: string } };

@Controller('reviews')
export class SellerReviewsController {
  constructor(private readonly reviews: SellerReviewsService) {}

  @Get()
  findBySeller(@Query('sellerId', ParseObjectIdPipe) sellerId: string) {
    return this.reviews.findBySeller(sellerId.toLowerCase());
  }

  @Get('seller/:sellerId/rating')
  rating(@Param('sellerId', ParseObjectIdPipe) sellerId: string) {
    return this.reviews.rating(sellerId.toLowerCase());
  }

  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.reviews.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Student')
  create(
    @Body() dto: CreateSellerReviewDto, @Req() req: StudentRequest,
    @Headers('authorization') authorization: string,
  ) {
    return this.reviews.create(dto, req.user.sub, req.user.name, authorization);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Student')
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateSellerReviewDto, @Req() req: StudentRequest) {
    return this.reviews.update(id, req.user.sub, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Student')
  remove(@Param('id', ParseObjectIdPipe) id: string, @Req() req: StudentRequest) {
    return this.reviews.remove(id, req.user.sub);
  }
}
