import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SellerReviewsModule } from './seller-reviews/seller-reviews.module';

@Module({
  imports: [
    MongooseModule.forRoot(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017', {
      dbName: process.env.DB_NAME || 'marketplace_reviews_db',
    }),
    SellerReviewsModule,
  ],
})
export class AppModule {}
