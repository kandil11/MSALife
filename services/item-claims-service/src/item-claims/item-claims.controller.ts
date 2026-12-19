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
import { ItemClaimsService } from './item-claims.service';
import { CreateItemClaimDto } from './dto/create-item-claim.dto';
import { AlertsQueryDto, ReviewItemClaimDto, UpdateItemClaimDto } from './dto/update-item-claim.dto';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('item-claims')
export class ItemClaimsController {
  constructor(private readonly itemClaimsService: ItemClaimsService) {}

  @Get('health')
  health() {
    return { status: 'ok', service: 'item-claims-service', db: process.env.DB_NAME || 'item_claims_db' };
  }

  /** Real-time feature — HTTP Short Polling: GET /item-claims/alerts?since=<ISO_TIMESTAMP> */
  @UseGuards(JwtAuthGuard)
  @Get('alerts')
  alerts(@Query() query: AlertsQueryDto, @Req() req: any) {
    return this.itemClaimsService.alertsSince(req.user, query.since);
  }

  @UseGuards(JwtAuthGuard)
  @Get('mine')
  mine(@Req() req: any) {
    return this.itemClaimsService.findMine(req.user.sub);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Admin', 'Vendor/Club Admin')
  @Get()
  findAll(@Query('status') status?: string, @Query('foundItemId') foundItemId?: string) {
    return this.itemClaimsService.findAll({ status, foundItemId });
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string, @Req() req: any) {
    return this.itemClaimsService.findOne(id, req.user);
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  create(@Body() dto: CreateItemClaimDto, @Req() req: any) {
    return this.itemClaimsService.create(dto, req.user);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateItemClaimDto,
    @Req() req: any,
  ) {
    return this.itemClaimsService.updateProof(id, dto, req.user);
  }

  /** Approve or reject a claim — campus staff only. */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Admin', 'Vendor/Club Admin')
  @Patch(':id/review')
  review(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: ReviewItemClaimDto,
    @Req() req: any,
    @Headers('authorization') authHeader?: string,
  ) {
    return this.itemClaimsService.review(id, dto, req.user, authHeader);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  remove(@Param('id', ParseObjectIdPipe) id: string, @Req() req: any) {
    return this.itemClaimsService.remove(id, req.user);
  }
}
