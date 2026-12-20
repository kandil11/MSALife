import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { TeamService } from './teams.service';
import { CreateDto, UpdateDto, FilterDto } from './dto';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('teams')
export class TeamController {
  constructor(private readonly service: TeamService) {}

  @Get('health')
  health() { return { status: 'ok', db: process.env.DB_NAME || 'sports_teams_db' }; }

  @Get()
  list(@Query() filter: FilterDto) { return this.service.list(filter); }

  @Get('standings')
  standings(@Query() filter: FilterDto) { return this.service.standings(filter); }

  @Get(':id')
  get(@Param('id', ParseObjectIdPipe) id: string) { return this.service.get(id); }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Student', 'Vendor/Club Admin', 'Admin')
  create(@Body() dto: CreateDto, @Req() req: any) { return this.service.create(dto, req.user); }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Student', 'Vendor/Club Admin', 'Admin')
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateDto, @Req() req: any) {
    return this.service.update(id, dto, req.user);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Student', 'Vendor/Club Admin', 'Admin')
  archive(@Param('id', ParseObjectIdPipe) id: string, @Req() req: any) { return this.service.archive(id, req.user); }
}
