import { IsBoolean, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { DEPARTMENTS, Department } from '../schemas/suggestion.schema';

export class CreateSuggestionDto {
  @IsString()
  @MinLength(5)
  @MaxLength(120)
  title: string;

  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  body: string;

  @IsIn(DEPARTMENTS as unknown as string[])
  department: Department;

  @IsOptional()
  @IsBoolean()
  isAnonymous?: boolean;
}
