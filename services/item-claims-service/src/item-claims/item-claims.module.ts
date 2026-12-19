import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { ItemClaim, ItemClaimSchema } from './schemas/item-claim.schema';
import { ItemClaimsService } from './item-claims.service';
import { ItemClaimsController } from './item-claims.controller';
import { FoundItemsClientService } from './found-items-client.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: ItemClaim.name, schema: ItemClaimSchema }]),
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'msa-life-dev-jwt-secret-change-in-prod',
    }),
  ],
  controllers: [ItemClaimsController],
  providers: [ItemClaimsService, FoundItemsClientService, JwtAuthGuard, RolesGuard],
})
export class ItemClaimsModule {}
