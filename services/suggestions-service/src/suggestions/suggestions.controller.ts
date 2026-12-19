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
import { SuggestionsService } from './suggestions.service';
import { CreateSuggestionDto } from './dto/create-suggestion.dto';
import { UpdateSuggestionDto, UpdateSuggestionStatusDto } from './dto/update-suggestion.dto';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('suggestions')
export class SuggestionsController {
  constructor(private readonly suggestionsService: SuggestionsService) {}

  @Get('health')
  health() {
    return {
      status: 'ok',
      service: 'suggestions-service',
      db: process.env.DB_NAME || 'polls_suggestions_db',
    };
  }

  @Get()
  findAll(
    @Query('status') status?: string,
    @Query('department') department?: string,
    @Query('sort') sort?: string,
    @Query('search') search?: string,
  ) {
    return this.suggestionsService.findAll(status, department, sort, search);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me/upvotes')
  myUpvotes(@Req() req: any) {
    return this.suggestionsService.myUpvotes(req.user.sub);
  }

  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.suggestionsService.findOne(id);
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  create(@Body() dto: CreateSuggestionDto, @Req() req: any) {
    return this.suggestionsService.create(dto, req.user);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateSuggestionDto,
    @Req() req: any,
  ) {
    return this.suggestionsService.update(id, dto, req.user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Admin', 'Vendor/Club Admin')
  @Patch(':id/status')
  updateStatus(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateSuggestionStatusDto,
  ) {
    return this.suggestionsService.updateStatus(id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/upvote')
  upvote(@Param('id', ParseObjectIdPipe) id: string, @Req() req: any) {
    return this.suggestionsService.upvote(id, req.user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id/upvote')
  removeUpvote(@Param('id', ParseObjectIdPipe) id: string, @Req() req: any) {
    return this.suggestionsService.removeUpvote(id, req.user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  remove(@Param('id', ParseObjectIdPipe) id: string, @Req() req: any) {
    return this.suggestionsService.remove(id, req.user);
  }
}
