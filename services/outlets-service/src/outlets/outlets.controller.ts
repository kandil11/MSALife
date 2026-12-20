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
import { OutletService } from './outlets.service';
import { CreateOutletDto } from './dto/create-outlet.dto';
import { UpdateOutletDto } from './dto/update-outlet.dto';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
@Controller('outlets')
export class OutletController {
  constructor(private service: OutletService) {}
  @Get('health') health() {
    return { status: 'ok', service: 'outlets-service' };
  }
  @Get('events') events() {
    return this.service.events();
  }

  @Get() list(@Req() req: any) {
    return this.service.list();
  }
  @Get(':id') one(@Param('id', ParseObjectIdPipe) id: string, @Req() req: any) {
    return this.service.one(id);
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Vendor/Club Admin', 'Admin')
  @Post()
  create(@Body() dto: CreateOutletDto, @Req() req: any) {
    return this.service.create(dto, req.user);
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Vendor/Club Admin', 'Admin')
  @Patch(':id')
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateOutletDto,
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
