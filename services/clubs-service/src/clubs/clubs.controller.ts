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
import { ClubsService } from './clubs.service';
import { CreateClubDto } from './dto/create-club.dto';
import { UpdateClubDto } from './dto/update-club.dto';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('clubs')
export class ClubsController {
  constructor(private readonly clubsService: ClubsService) {}

  @Get('health')
  health() {
    return { status: 'ok', service: 'clubs-service', db: process.env.DB_NAME || 'clubs_db' };
  }

  @Get()
  findAll(@Query('category') category?: string, @Query('search') search?: string) {
    return this.clubsService.findAll(category, search);
  }

  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.clubsService.findOne(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Vendor/Club Admin', 'Admin')
  @Post()
  create(@Body() dto: CreateClubDto, @Req() req: any) {
    return this.clubsService.create(dto, req.user?.sub);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Vendor/Club Admin', 'Admin')
  @Patch(':id')
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateClubDto) {
    return this.clubsService.update(id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/join')
  join(@Param('id', ParseObjectIdPipe) id: string, @Req() req: any) {
    return this.clubsService.joinClub(id, req.user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id/leave')
  leave(@Param('id', ParseObjectIdPipe) id: string, @Req() req: any) {
    return this.clubsService.leaveClub(id, req.user.sub);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Admin')
  @Delete(':id')
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.clubsService.remove(id);
  }
}
