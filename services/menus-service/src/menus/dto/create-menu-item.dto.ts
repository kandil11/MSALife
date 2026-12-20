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
export class CreateMenuItemDto {
  @IsMongoId() outletId: string;
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 300)
  name: string;
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 300)
  description: string;
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(100000) priceEgp: number;
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 300)
  category: string;
  @IsBoolean() isAvailable: boolean;
  @IsInt() @Min(0) @Max(600) prepMinutes: number;
}
