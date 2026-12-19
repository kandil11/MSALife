import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import {
  DEPARTMENTS,
  Department,
  SUGGESTION_STATUSES,
  SuggestionStatus,
} from '../schemas/suggestion.schema';

/** Author edits (only while the suggestion is still "submitted"). */
export class UpdateSuggestionDto {
  @IsOptional()
  @IsString()
  @MinLength(5)
  @MaxLength(120)
  title?: string;

  @IsOptional()
  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  body?: string;

  @IsOptional()
  @IsIn(DEPARTMENTS as unknown as string[])
  department?: Department;
}

/** Moderator status change (Admin / Club Admin). */
export class UpdateSuggestionStatusDto {
  @IsIn(SUGGESTION_STATUSES as unknown as string[])
  status: SuggestionStatus;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  adminResponse?: string;
}
