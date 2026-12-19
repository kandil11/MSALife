import { IsDateString, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { DROPOFF_DESKS, ITEM_CATEGORIES, ItemCategory } from '../schemas/found-item.schema';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateFoundItemDto {
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  itemName: string;

  @IsIn(ITEM_CATEGORIES as unknown as string[])
  category: ItemCategory;

  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  foundLocation: string;

  @IsDateString()
  foundDate: string;

  @IsIn(DROPOFF_DESKS as unknown as string[])
  dropoffDesk: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(400)
  description?: string;
}
