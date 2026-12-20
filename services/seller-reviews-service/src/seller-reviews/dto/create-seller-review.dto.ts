import { IsMongoId } from 'class-validator';
import { ReviewContentDto } from './review-content.dto';

export class CreateSellerReviewDto extends ReviewContentDto {
  @IsMongoId()
  offerId: string;
}
