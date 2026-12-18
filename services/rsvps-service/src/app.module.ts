import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RsvpsModule } from './rsvps/rsvps.module';

@Module({
  imports: [
    MongooseModule.forRoot(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017', {
      dbName: process.env.DB_NAME || 'rsvps_db',
    }),
    RsvpsModule,
  ],
})
export class AppModule {}
