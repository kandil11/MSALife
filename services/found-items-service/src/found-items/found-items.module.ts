import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { FoundItem, FoundItemSchema } from './schemas/found-item.schema';
import { FoundItemsService } from './found-items.service';
import { FoundItemsController } from './found-items.controller';
import { AnnouncementsIntegrationService } from './announcements-integration.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: FoundItem.name, schema: FoundItemSchema }]),
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'msa-life-dev-jwt-secret-change-in-prod',
    }),
  ],
  controllers: [FoundItemsController],
  providers: [FoundItemsService, AnnouncementsIntegrationService, JwtAuthGuard, RolesGuard],
})
export class FoundItemsModule {}
