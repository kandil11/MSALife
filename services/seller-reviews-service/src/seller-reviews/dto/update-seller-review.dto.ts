import { ValidateIf } from 'class-validator';
import { ReviewContentDto } from './review-content.dto';

export class UpdateSellerReviewDto extends ReviewContentDto {
  @ValidateIf((_, value) => value !== undefined)
  declare rating: number;
}
