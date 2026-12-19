import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { FoundItemsService } from './found-items.service';
import { CreateFoundItemDto } from './dto/create-found-item.dto';
import { UpdateFoundItemDto, UpdateFoundItemStatusDto } from './dto/update-found-item.dto';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { DROPOFF_DESKS, ITEM_CATEGORIES } from './schemas/found-item.schema';

@Controller('found-items')
export class FoundItemsController {
  constructor(private readonly foundItemsService: FoundItemsService) {}

  @Get('health')
  health() {
    return { status: 'ok', service: 'found-items-service', db: process.env.DB_NAME || 'found_items_db' };
  }

  @Get('meta')
  meta() {
    return { categories: ITEM_CATEGORIES, dropoffDesks: DROPOFF_DESKS };
  }

  @Get()
  findAll(
    @Query('status') status?: string,
    @Query('category') category?: string,
    @Query('search') search?: string,
  ) {
    return this.foundItemsService.findAll({ status, category, search });
  }

  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.foundItemsService.findOne(id);
  }

  /** Any signed-in student or staff member can log an item they handed in to a desk. */
  @UseGuards(JwtAuthGuard)
  @Post()
  create(
    @Body() dto: CreateFoundItemDto,
    @Req() req: any,
    @Headers('authorization') authHeader?: string,
  ) {
    return this.foundItemsService.create(dto, req.user, authHeader);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Admin', 'Vendor/Club Admin')
  @Patch(':id')
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateFoundItemDto) {
    return this.foundItemsService.update(id, dto);
  }

  /** Called by staff (or by item-claims-service on their behalf) when a claim is approved. */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Admin', 'Vendor/Club Admin')
  @Patch(':id/status')
  updateStatus(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateFoundItemStatusDto,
  ) {
    return this.foundItemsService.updateStatus(id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Admin')
  @Delete(':id')
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.foundItemsService.remove(id);
  }
}
