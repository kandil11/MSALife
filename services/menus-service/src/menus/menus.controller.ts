import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { MenuItemService } from './menus.service';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
@Controller('menus')
export class MenuItemController {
  constructor(private service: MenuItemService) {}
  @Get('health') health() {
    return { status: 'ok', service: 'menus-service' };
  }

  @Get() list(@Req() req: any, @Query('outletId') outletId?: string) {
    return this.service.list(outletId);
  }
  @Get(':id') one(@Param('id', ParseObjectIdPipe) id: string, @Req() req: any) {
    return this.service.one(id);
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Vendor/Club Admin', 'Admin')
  @Post()
  create(@Body() dto: CreateMenuItemDto, @Req() req: any) {
    return this.service.create(dto, req.user);
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Vendor/Club Admin', 'Admin')
  @Patch(':id')
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateMenuItemDto,
    @Req() req: any,
  ) {
    return this.service.update(id, dto, req.user);
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Vendor/Club Admin', 'Admin')
  @Delete(':id')
  remove(@Param('id', ParseObjectIdPipe) id: string, @Req() req: any) {
    return this.service.remove(id, req.user);
  }
}
