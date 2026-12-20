import { Transform } from 'class-transformer';
import { IsIn, IsNumber, IsString, Max, MaxLength, Min, ValidateIf } from 'class-validator';
import { OFFER_DECISIONS } from '../schemas/offer.schema';

export class UpdateOfferDto {
  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }) => typeof value === 'string' && value.trim() ? Number(value) : value)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(1000000)
  offerAmountEgp?: number;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(500)
  message?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsIn(OFFER_DECISIONS)
  status?: typeof OFFER_DECISIONS[number];
}
