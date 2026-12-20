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
export class CreateOutletDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 300)
  name: string;
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 300)
  zone: string;
  @ValidateIf((_, v) => v !== undefined)
  @IsString()
  @Length(1, 100)
  building?: string;
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 300)
  openHours: string;
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 300)
  cuisineType: string;
  @IsBoolean() isOpen: boolean;
}
