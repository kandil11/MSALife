import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { Club, ClubSchema } from './schemas/club.schema';
import { ClubsService } from './clubs.service';
import { ClubsController } from './clubs.controller';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Club.name, schema: ClubSchema }]),
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'msa-life-dev-jwt-secret-change-in-prod',
    }),
  ],
  controllers: [ClubsController],
  providers: [ClubsService, JwtAuthGuard, RolesGuard],
})
export class ClubsModule {}
