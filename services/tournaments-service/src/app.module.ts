import './load-env';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TournamentModule } from './tournaments/tournaments.module';

@Module({
  imports: [
    MongooseModule.forRoot(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017', {
      dbName: process.env.DB_NAME || 'sports_tournaments_db',
      serverSelectionTimeoutMS: 5000,
    }),
    TournamentModule,
  ],
})
export class AppModule {}
