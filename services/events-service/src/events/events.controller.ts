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
import { EventsService } from './events.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto, UpdateRsvpCountDto } from './dto/update-event.dto';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get('health')
  health() {
    return { status: 'ok', service: 'events-service', db: process.env.DB_NAME || 'events_db' };
  }

  @Get()
  findAll(
    @Query('clubId') clubId?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    return this.eventsService.findAll(clubId, status, search);
  }

  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.eventsService.findOne(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Vendor/Club Admin', 'Admin')
  @Post()
  create(
    @Body() dto: CreateEventDto,
    @Req() req: any,
    @Headers('authorization') authHeader?: string,
  ) {
    return this.eventsService.create(dto, req.user?.sub, authHeader);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Vendor/Club Admin', 'Admin')
  @Patch(':id')
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateEventDto) {
    return this.eventsService.update(id, dto);
  }

  @Patch(':id/rsvp-count')
  syncRsvpCount(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateRsvpCountDto,
  ) {
    return this.eventsService.syncRsvpCount(id, dto.rsvpCount);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Vendor/Club Admin', 'Admin')
  @Delete(':id')
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.eventsService.remove(id);
  }
}
