import { Transform } from 'class-transformer';
import { IsMongoId, IsNumber, IsString, Max, MaxLength, Min, ValidateIf } from 'class-validator';

export class CreateOfferDto {
  @IsMongoId()
  listingId: string;

  @Transform(({ value }) => typeof value === 'string' && value.trim() ? Number(value) : value)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(1000000)
  offerAmountEgp: number;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(500)
  message?: string;
}
