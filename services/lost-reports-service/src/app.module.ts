import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LostReportsModule } from './lost-reports/lost-reports.module';

@Module({
  imports: [
    MongooseModule.forRoot(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017', {
      dbName: process.env.DB_NAME || 'lost_reports_db',
    }),
    LostReportsModule,
  ],
})
export class AppModule {}
