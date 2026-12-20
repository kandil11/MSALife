import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Listing, ListingSchema } from './schemas/listing.schema';
import { ListingsController } from './listings.controller';
import { ListingsService } from './listings.service';

@Module({
  imports: [JwtModule.register({}), MongooseModule.forFeature([{ name: Listing.name, schema: ListingSchema }])],
  controllers: [ListingsController],
  providers: [ListingsService, JwtAuthGuard, RolesGuard],
})
export class ListingsModule {}
