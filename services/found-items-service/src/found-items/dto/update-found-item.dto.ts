import { IsDateString, IsIn, IsMongoId, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { Transform } from 'class-transformer';
import {
  DROPOFF_DESKS,
  FoundItemStatus,
  ITEM_CATEGORIES,
  ItemCategory,
} from '../schemas/found-item.schema';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class UpdateFoundItemDto {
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
  foundLocation?: string;

  @IsOptional()
  @IsDateString()
  foundDate?: string;

  @IsOptional()
  @IsIn(DROPOFF_DESKS as unknown as string[])
  dropoffDesk?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(400)
  description?: string;
}

export class UpdateFoundItemStatusDto {
  @IsIn(['unclaimed', 'claimed'])
  status: FoundItemStatus;

  @IsOptional()
  @IsMongoId()
  claimId?: string;
}
