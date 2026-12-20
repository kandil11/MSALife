import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Offer, OfferSchema } from './schemas/offer.schema';
import { OffersController } from './offers.controller';
import { OffersIntegrationsService } from './offers-integrations.service';
import { OffersService } from './offers.service';

@Module({
  imports: [JwtModule.register({}), MongooseModule.forFeature([{ name: Offer.name, schema: OfferSchema }])],
  controllers: [OffersController],
  providers: [OffersService, OffersIntegrationsService, JwtAuthGuard, RolesGuard],
})
export class OffersModule {}
