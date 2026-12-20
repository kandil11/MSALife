import { IsMongoId, IsNumber, Max, Min } from 'class-validator';

export class NewOfferEventDto {
  @IsMongoId()
  offerId: string;

  @IsMongoId()
  listingId: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(1000000)
  offerAmountEgp: number;
}
