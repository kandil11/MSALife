import { IsDateString, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { ITEM_CATEGORIES, ItemCategory } from '../schemas/lost-report.schema';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateLostReportDto {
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
  lastSeenLocation: string;

  @IsDateString()
  lostDate: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(600)
  description?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(120)
  contactHint?: string;
}
