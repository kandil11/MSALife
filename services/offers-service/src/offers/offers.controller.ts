import {
  Body, Controller, Delete, Get, Headers, HttpCode, Param, Patch, Post, Query, Req, UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { CreateOfferDto } from './dto/create-offer.dto';
import { UpdateOfferDto } from './dto/update-offer.dto';
import { OffersService } from './offers.service';

type StudentRequest = Request & { user: { sub: string; name: string } };

@Controller('offers')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('Student')
export class OffersController {
  constructor(private readonly offers: OffersService) {}

  @Get()
  findMine(@Req() req: StudentRequest, @Query('listingId') listingId?: string) {
    const id = listingId === undefined ? undefined : new ParseObjectIdPipe().transform(listingId).toLowerCase();
    return this.offers.findMine(req.user.sub, id);
  }

  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string, @Req() req: StudentRequest) {
    return this.offers.findOne(id, req.user.sub);
  }

  @Post()
  create(@Body() dto: CreateOfferDto, @Req() req: StudentRequest) {
    return this.offers.create(dto, req.user.sub, req.user.name);
  }

  @Patch(':id')
  update(
    @Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateOfferDto,
    @Req() req: StudentRequest, @Headers('authorization') authorization: string,
  ) {
    return this.offers.update(id, req.user.sub, dto, authorization);
  }

  @Post(':id/retry-notification')
  @HttpCode(200)
  retry(@Param('id', ParseObjectIdPipe) id: string, @Req() req: StudentRequest) {
    return this.offers.deliver(id, req.user.sub);
  }

  @Delete(':id')
  remove(@Param('id', ParseObjectIdPipe) id: string, @Req() req: StudentRequest) {
    return this.offers.remove(id, req.user.sub);
  }
}
