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
import { PollsService } from './polls.service';
import { CreatePollDto } from './dto/create-poll.dto';
import { UpdatePollDto } from './dto/update-poll.dto';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('polls')
export class PollsController {
  constructor(private readonly pollsService: PollsService) {}

  @Get('health')
  health() {
    return { status: 'ok', service: 'polls-service', db: process.env.DB_NAME || 'polls_db' };
  }

  @Get()
  findAll(
    @Query('status') status?: string,
    @Query('category') category?: string,
    @Query('eventId') eventId?: string,
  ) {
    return this.pollsService.findAll(status, category, eventId);
  }

  /** Teammate integration: upcoming Clubs & Events events to link a feedback poll to. */
  @Get('event-options')
  eventOptions() {
    return this.pollsService.listEventOptions();
  }

  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.pollsService.findOne(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Admin', 'Vendor/Club Admin')
  @Post()
  create(@Body() dto: CreatePollDto, @Req() req: any) {
    return this.pollsService.create(dto, req.user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Admin', 'Vendor/Club Admin')
  @Patch(':id')
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdatePollDto) {
    return this.pollsService.update(id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Admin', 'Vendor/Club Admin')
  @Patch(':id/close')
  close(@Param('id', ParseObjectIdPipe) id: string) {
    return this.pollsService.close(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Admin')
  @Delete(':id')
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.pollsService.remove(id);
  }
}
