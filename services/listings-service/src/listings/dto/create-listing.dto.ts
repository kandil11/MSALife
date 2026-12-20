import { Transform } from 'class-transformer';
import { IsIn, IsNumber, IsString, Length, Max, Min } from 'class-validator';
import { CATEGORIES, CONDITIONS } from '../schemas/listing.schema';

export class CreateListingDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @Length(3, 100)
  title: string;

  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @Length(5, 2000)
  description: string;

  @IsIn(CATEGORIES)
  category: string;

  @Transform(({ value }) => typeof value === 'string' && value.trim() ? Number(value) : value)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(1000000)
  priceEgp: number;

  @IsIn(CONDITIONS)
  condition: string;
}
