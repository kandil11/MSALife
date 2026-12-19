import { Type } from 'class-transformer';
import { IsMongoId, IsOptional, IsString, MinLength, ValidateNested } from 'class-validator';
import { PollSnapshotDto } from './poll-snapshot.dto';

export class CastVoteDto {
  @IsMongoId()
  pollId: string;

  @IsString()
  @MinLength(1)
  optionId: string;

  /**
   * Optional fallback snapshot (the client already has the poll from /api/polls).
   * Used only if polls-service has not yet pushed this poll to votes-service.
   */
  @IsOptional()
  @ValidateNested()
  @Type(() => PollSnapshotDto)
  pollSnapshot?: PollSnapshotDto;
}
