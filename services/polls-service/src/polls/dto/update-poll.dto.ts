import { IsDateString, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { POLL_CATEGORIES, PollCategory, PollStatus } from '../schemas/poll.schema';

/**
 * Options are intentionally NOT editable after creation —
 * changing them would invalidate votes already cast.
 */
export class UpdatePollDto {
  @IsOptional()
  @IsString()
  @MinLength(5)
  @MaxLength(200)
  question?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsOptional()
  @IsIn(POLL_CATEGORIES as unknown as string[])
  category?: PollCategory;

  @IsOptional()
  @IsDateString()
  closesAt?: string;

  @IsOptional()
  @IsIn(['open', 'closed'])
  status?: PollStatus;
}
