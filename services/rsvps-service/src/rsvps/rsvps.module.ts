import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { Rsvp, RsvpSchema } from './schemas/rsvp.schema';
import { RsvpsService } from './rsvps.service';
import { RsvpsController } from './rsvps.controller';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Rsvp.name, schema: RsvpSchema }]),
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'msa-life-dev-jwt-secret-change-in-prod',
    }),
  ],
  controllers: [RsvpsController],
  providers: [RsvpsService, JwtAuthGuard, RolesGuard],
})
export class RsvpsModule {}
