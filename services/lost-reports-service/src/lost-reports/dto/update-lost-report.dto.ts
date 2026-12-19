import { IsDateString, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { ITEM_CATEGORIES, ItemCategory, LostReportStatus } from '../schemas/lost-report.schema';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class UpdateLostReportDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  itemName?: string;

  @IsOptional()
  @IsIn(ITEM_CATEGORIES as unknown as string[])
  category?: ItemCategory;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  lastSeenLocation?: string;

  @IsOptional()
  @IsDateString()
  lostDate?: string;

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

  @IsOptional()
  @IsIn(['open', 'resolved'])
  status?: LostReportStatus;
}
