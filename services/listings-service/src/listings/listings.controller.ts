import {
  Body, Controller, Delete, Get, Headers, HttpCode, Param, Patch, Post, Query,
  RawBodyRequest, Req, UnauthorizedException, UseGuards,
} from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { Request } from 'express';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { CreateListingDto } from './dto/create-listing.dto';
import { UpdateListingDto } from './dto/update-listing.dto';
import { NewOfferEventDto } from './dto/new-offer-event.dto';
import { ListingsService } from './listings.service';

type StudentRequest = Request & { user: { sub: string; name: string } };

@Controller('listings')
export class ListingsController {
  constructor(private readonly listings: ListingsService) {}

  @Get('health')
  health() { return { status: 'ok' }; }

  @Get()
  findAll(@Query('category') category?: string) {
    return this.listings.findAll(typeof category === 'string' ? category : undefined);
  }

  @Get('mine')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Student')
  findMine(@Req() req: StudentRequest) {
    return this.listings.findMine(req.user.sub);
  }

  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.listings.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Student')
  create(@Body() dto: CreateListingDto, @Req() req: StudentRequest) {
    return this.listings.create(dto, req.user.sub, req.user.name);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Student')
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateListingDto, @Req() req: StudentRequest) {
    return this.listings.update(id, req.user.sub, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Student')
  remove(@Param('id', ParseObjectIdPipe) id: string, @Req() req: StudentRequest) {
    return this.listings.remove(id, req.user.sub);
  }

  @Post('webhooks/new-offer')
  @HttpCode(200)
  newOffer(
    @Headers('x-webhook-signature') signature: string | undefined,
    @Req() req: RawBodyRequest<Request>,
    @Body() dto: NewOfferEventDto,
  ) {
    const secret = process.env.MARKETPLACE_WEBHOOK_SECRET;
    if (!secret || !req.rawBody || !signature || !/^[a-f0-9]{64}$/.test(signature)) {
      throw new UnauthorizedException('Invalid webhook signature');
    }
    const expected = createHmac('sha256', secret).update(req.rawBody).digest();
    if (!timingSafeEqual(expected, Buffer.from(signature, 'hex'))) {
      throw new UnauthorizedException('Invalid webhook signature');
    }
    return this.listings.recordNewOffer(dto);
  }
}
