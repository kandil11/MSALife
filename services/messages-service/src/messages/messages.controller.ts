import { Controller, Get, Post, Delete, Patch, Body, Req, Param, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { MessagesService, Actor } from './messages.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { UpdateMessageDto } from './dto/update-message.dto';

@Controller('messages')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('Student', 'Vendor/Club Admin', 'Admin')
export class MessagesController {
  constructor(private readonly service: MessagesService) {}

  @Get()
  list(@Query('channelId', ParseObjectIdPipe) channelId: string) {
    return this.service.list(channelId);
  }

  @Get(':id')
  get(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.get(id);
  }

  @Post()
  create(@Body() dto: CreateMessageDto, @Req() req: { user: Actor }) {
    return this.service.create(dto, req.user);
  }

  @Patch(':id')
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateMessageDto, @Req() req: { user: Actor }) {
    return this.service.update(id, dto, req.user);
  }

  @Delete(':id')
  remove(@Param('id', ParseObjectIdPipe) id: string, @Req() req: { user: Actor }) {
    return this.service.remove(id, req.user);
  }
}
