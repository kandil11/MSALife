import { PartialType } from '@nestjs/mapped-types';
import { IsIn, ValidateIf } from 'class-validator';
import { CreateListingDto } from './create-listing.dto';
import { LISTING_STATUSES } from '../schemas/listing.schema';

export class UpdateListingDto extends PartialType(CreateListingDto, { skipNullProperties: false }) {
  @ValidateIf((_, value) => value !== undefined)
  @IsIn(LISTING_STATUSES)
  status?: string;
}
