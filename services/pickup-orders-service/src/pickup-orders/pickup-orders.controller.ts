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
import { PickupOrderService } from './pickup-orders.service';
import { CreatePickupOrderDto } from './dto/create-pickup-order.dto';
import { UpdatePickupOrderDto } from './dto/update-pickup-order.dto';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
@Controller('orders')
export class PickupOrderController {
  constructor(private service: PickupOrderService) {}
  @Get('health') health() {
    return { status: 'ok', service: 'pickup-orders-service' };
  }

  @UseGuards(JwtAuthGuard) @Get(':id/status-poll') poll(
    @Param('id', ParseObjectIdPipe) id: string,
    @Query('lastStatus') last: string,
    @Req() req: any,
  ) {
    return this.service.poll(id, last, req.user, req.res);
  }
  @UseGuards(JwtAuthGuard) @Get() list(@Req() req: any) {
    return this.service.list(req.user);
  }
  @UseGuards(JwtAuthGuard) @Get(':id') one(
    @Param('id', ParseObjectIdPipe) id: string,
    @Req() req: any,
  ) {
    return this.service.one(id, req.user);
  }
  @UseGuards(JwtAuthGuard, RolesGuard) @Roles('Student') @Post() create(
    @Body() dto: CreatePickupOrderDto,
    @Req() req: any,
  ) {
    return this.service.create(dto, req.user);
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Vendor/Club Admin', 'Admin')
  @Patch(':id')
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdatePickupOrderDto,
    @Req() req: any,
  ) {
    return this.service.update(id, dto, req.user);
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Student', 'Admin')
  @Delete(':id')
  remove(@Param('id', ParseObjectIdPipe) id: string, @Req() req: any) {
    return this.service.remove(id, req.user);
  }
}
