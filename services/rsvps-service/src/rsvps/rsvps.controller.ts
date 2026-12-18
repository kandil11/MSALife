import {
  Body,
  Controller,
  Delete,
  Get,
  MessageEvent,
  Param,
  Post,
  Query,
  Req,
  Sse,
  UseGuards,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { RsvpsService } from './rsvps.service';
import { CreateRsvpDto } from './dto/create-rsvp.dto';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('rsvps')
export class RsvpsController {
  constructor(private readonly rsvpsService: RsvpsService) {}

  @Get('health')
  health() {
    return { status: 'ok', service: 'rsvps-service', realtime: 'SSE', db: process.env.DB_NAME || 'rsvps_db' };
  }

  // Real-time SSE stream for all campus events
  @Sse('stream')
  streamAll(): Observable<MessageEvent> {
    return this.rsvpsService.getStream();
  }

  // Real-time SSE stream for a single event's live RSVP & seat count
  @Sse('stream/:eventId')
  streamByEvent(@Param('eventId') eventId: string): Observable<MessageEvent> {
    return this.rsvpsService.getStream(eventId);
  }

  @Get()
  findAll(@Query('eventId') eventId?: string, @Query('userId') userId?: string) {
    return this.rsvpsService.findAll(eventId, userId);
  }

  @Get('stats/:eventId')
  getEventStats(@Param('eventId') eventId: string) {
    return this.rsvpsService.getEventStats(eventId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('mine')
  findMine(@Req() req: any) {
    return this.rsvpsService.findAll(undefined, req.user.sub);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Student', 'Vendor/Club Admin', 'Admin')
  @Post()
  create(@Body() dto: CreateRsvpDto, @Req() req: any) {
    return this.rsvpsService.createRsvp(dto, req.user);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  cancel(@Param('id', ParseObjectIdPipe) id: string, @Req() req: any) {
    return this.rsvpsService.cancelRsvp(id, req.user.sub);
  }
}
