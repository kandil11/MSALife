import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { PickupOrder, PickupOrderSchema } from './schemas/pickup-order.schema';
import { PickupOrderService } from './pickup-orders.service';
import { PickupOrderController } from './pickup-orders.controller';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PickupOrder.name, schema: PickupOrderSchema },
    ]),
    JwtModule.register({
      secret:
        process.env.JWT_SECRET || 'msa-life-dev-jwt-secret-change-in-prod',
    }),
  ],
  controllers: [PickupOrderController],
  providers: [PickupOrderService, JwtAuthGuard, RolesGuard],
})
export class PickupOrderModule {}
