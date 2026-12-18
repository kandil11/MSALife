import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ClubsModule } from './clubs/clubs.module';

@Module({
  imports: [
    MongooseModule.forRoot(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017', {
      dbName: process.env.DB_NAME || 'clubs_db',
    }),
    ClubsModule,
  ],
})
export class AppModule {}
