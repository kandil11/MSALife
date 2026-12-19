import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsIn,
  IsMongoId,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { POLL_CATEGORIES, PollCategory } from '../schemas/poll.schema';

export class CreatePollDto {
  @IsString()
  @MinLength(5)
  @MaxLength(200)
  question: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsIn(POLL_CATEGORIES as unknown as string[])
  category: PollCategory;

  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(8)
  @IsString({ each: true })
  @MinLength(1, { each: true })
  @MaxLength(120, { each: true })
  options: string[];

  @IsDateString()
  closesAt: string;

  /** Optional: link this poll to a Clubs & Events event (fetched via the API Gateway). */
  @IsOptional()
  @IsMongoId()
  eventId?: string;
}
