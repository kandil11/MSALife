import './load-env';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TeamModule } from './teams/teams.module';

@Module({
  imports: [
    MongooseModule.forRoot(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017', {
      dbName: process.env.DB_NAME || 'sports_teams_db',
      serverSelectionTimeoutMS: 5000,
    }),
    TeamModule,
  ],
})
export class AppModule {}
