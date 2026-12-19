import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Headers,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { VotesService } from './votes.service';
import { CastVoteDto } from './dto/cast-vote.dto';
import { PollSnapshotDto } from './dto/poll-snapshot.dto';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('votes')
export class VotesController {
  constructor(private readonly votesService: VotesService) {}

  @Get('health')
  health() {
    return { status: 'ok', service: 'votes-service', db: process.env.DB_NAME || 'polls_votes_db' };
  }

  /** Any signed-in user (Student, Club Admin, Admin) may vote once per poll. */
  @UseGuards(JwtAuthGuard)
  @Post()
  cast(@Body() dto: CastVoteDto, @Req() req: any) {
    return this.votesService.castVote(dto, req.user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me/:pollId')
  myVote(@Param('pollId', ParseObjectIdPipe) pollId: string, @Req() req: any) {
    return this.votesService.myVote(pollId, req.user.sub);
  }

  @Get('results/:pollId')
  results(@Param('pollId', ParseObjectIdPipe) pollId: string) {
    return this.votesService.getResults(pollId);
  }

  /**
   * Real-time feature — HTTP Long Polling.
   * GET /votes/poll/:pollId?version=<n>
   * Held open until results change past version n, or LONG_POLL_TIMEOUT_MS elapses.
   */
  @Get('poll/:pollId')
  longPoll(
    @Param('pollId', ParseObjectIdPipe) pollId: string,
    @Query('version') version: string,
    @Req() req: Request,
  ) {
    const sinceVersion = Number.isFinite(Number(version)) ? Number(version) : -1;
    const timeoutMs = Math.min(Number(process.env.LONG_POLL_TIMEOUT_MS) || 25000, 55000);
    return this.votesService.waitForResults(pollId, sinceVersion, timeoutMs, (cleanup) =>
      req.on('close', cleanup),
    );
  }

  /** Moderation: wipe all ballots for a poll (e.g. a poll was compromised). Admin only. */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('Admin')
  @Delete('reset/:pollId')
  reset(@Param('pollId', ParseObjectIdPipe) pollId: string) {
    return this.votesService.resetVotes(pollId);
  }

  /** Internal: polls-service pushes poll snapshots here (keeps polls_db and polls_votes_db isolated). */
  @Put('snapshots/:pollId')
  upsertSnapshot(
    @Param('pollId', ParseObjectIdPipe) pollId: string,
    @Body() dto: PollSnapshotDto,
    @Headers('x-internal-key') internalKey?: string,
  ) {
    const expected = process.env.INTERNAL_SYNC_KEY;
    if (expected && internalKey !== expected) {
      throw new ForbiddenException('Invalid internal sync key');
    }
    return this.votesService.upsertSnapshot(pollId, dto);
  }
}
