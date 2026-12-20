import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { MenuItem, MenuItemSchema } from './schemas/menu-item.schema';
import { MenuItemService } from './menus.service';
import { MenuItemController } from './menus.controller';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: MenuItem.name, schema: MenuItemSchema },
    ]),
    JwtModule.register({
      secret:
        process.env.JWT_SECRET || 'msa-life-dev-jwt-secret-change-in-prod',
    }),
  ],
  controllers: [MenuItemController],
  providers: [MenuItemService, JwtAuthGuard, RolesGuard],
})
export class MenuItemModule {}
