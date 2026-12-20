import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PickupOrderModule } from './pickup-orders/pickup-orders.module';

@Module({
  imports: [
    MongooseModule.forRoot(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017', {
      dbName: process.env.DB_NAME || 'food_orders_db',
    }),
    PickupOrderModule,
  ],
})
export class AppModule {}
