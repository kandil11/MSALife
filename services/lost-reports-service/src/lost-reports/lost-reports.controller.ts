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
import { LostReportsService } from './lost-reports.service';
import { CreateLostReportDto } from './dto/create-lost-report.dto';
import { UpdateLostReportDto } from './dto/update-lost-report.dto';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { ITEM_CATEGORIES } from './schemas/lost-report.schema';

@Controller('lost-reports')
export class LostReportsController {
  constructor(private readonly lostReportsService: LostReportsService) {}

  @Get('health')
  health() {
    return {
      status: 'ok',
      service: 'lost-reports-service',
      db: process.env.DB_NAME || 'lost_reports_db',
    };
  }

  @Get('categories')
  categories() {
    return ITEM_CATEGORIES;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Admin', 'Vendor/Club Admin')
  @Get('stats')
  stats() {
    return this.lostReportsService.stats();
  }

  @UseGuards(JwtAuthGuard)
  @Get('mine')
  mine(@Req() req: any) {
    return this.lostReportsService.findAll({ reporterId: req.user.sub, status: 'all' });
  }

  @Get()
  findAll(
    @Query('status') status?: string,
    @Query('category') category?: string,
    @Query('search') search?: string,
  ) {
    return this.lostReportsService.findAll({ status, category, search });
  }

  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.lostReportsService.findOne(id);
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  create(@Body() dto: CreateLostReportDto, @Req() req: any) {
    return this.lostReportsService.create(dto, req.user);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateLostReportDto,
    @Req() req: any,
  ) {
    return this.lostReportsService.update(id, dto, req.user);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id/resolve')
  resolve(@Param('id', ParseObjectIdPipe) id: string, @Req() req: any) {
    return this.lostReportsService.resolve(id, req.user);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  remove(@Param('id', ParseObjectIdPipe) id: string, @Req() req: any) {
    return this.lostReportsService.remove(id, req.user);
  }
}
