import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { Outlet, OutletSchema } from './schemas/outlet.schema';
import { OutletService } from './outlets.service';
import { OutletController } from './outlets.controller';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Outlet.name, schema: OutletSchema }]),
    JwtModule.register({
      secret:
        process.env.JWT_SECRET || 'msa-life-dev-jwt-secret-change-in-prod',
    }),
  ],
  controllers: [OutletController],
  providers: [OutletService, JwtAuthGuard, RolesGuard],
})
export class OutletModule {}
