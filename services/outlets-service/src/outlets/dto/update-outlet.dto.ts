import { Transform } from 'class-transformer';
import {
  ValidateIf,
  IsMongoId,
  IsString,
  Length,
  IsBoolean,
  IsNumber,
  IsInt,
  Min,
  Max,
} from 'class-validator';
export class UpdateOutletDto {
  @ValidateIf((_, v) => v !== undefined)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 300)
  name?: string;
  @ValidateIf((_, v) => v !== undefined)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 300)
  zone?: string;
  @ValidateIf((_, v) => v !== undefined)
  @IsString()
  @Length(1, 100)
  building?: string;
  @ValidateIf((_, v) => v !== undefined)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 300)
  openHours?: string;
  @ValidateIf((_, v) => v !== undefined)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 300)
  cuisineType?: string;
  @ValidateIf((_, v) => v !== undefined) @IsBoolean() isOpen?: boolean;
}
