import { IsMongoId, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { Transform } from 'class-transformer';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateItemClaimDto {
  @IsMongoId()
  foundItemId: string;

  /**
   * Snapshot fields sent by the form. Used only if found-items-service cannot be
   * reached; otherwise the service overwrites them with the verified values.
   */
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  itemName: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  itemCategory?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  foundLocation?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  dropoffDesk?: string;

  @Transform(trim)
  @IsString()
  @MinLength(15, { message: 'Please describe the item in a bit more detail (at least 15 characters).' })
  @MaxLength(800)
  verificationProof: string;
}
