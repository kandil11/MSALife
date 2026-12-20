import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { SellerReview, SellerReviewSchema } from './schemas/seller-review.schema';
import { SellerReviewsController } from './seller-reviews.controller';
import { SellerReviewsService } from './seller-reviews.service';

@Module({
  imports: [JwtModule.register({}), MongooseModule.forFeature([{ name: SellerReview.name, schema: SellerReviewSchema }])],
  controllers: [SellerReviewsController],
  providers: [SellerReviewsService, JwtAuthGuard, RolesGuard],
})
export class SellerReviewsModule {}
