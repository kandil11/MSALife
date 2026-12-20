import { Transform } from 'class-transformer';
import { IsInt, IsString, Max, MaxLength, Min, ValidateIf } from 'class-validator';

export class ReviewContentDto {
  @Transform(({ value }) => typeof value === 'string' && value.trim() ? Number(value) : value)
  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(1000)
  comment?: string;
}
