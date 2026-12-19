import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { LostReport, LostReportSchema } from './schemas/lost-report.schema';
import { LostReportsService } from './lost-reports.service';
import { LostReportsController } from './lost-reports.controller';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: LostReport.name, schema: LostReportSchema }]),
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'msa-life-dev-jwt-secret-change-in-prod',
    }),
  ],
  controllers: [LostReportsController],
  providers: [LostReportsService, JwtAuthGuard, RolesGuard],
})
export class LostReportsModule {}
