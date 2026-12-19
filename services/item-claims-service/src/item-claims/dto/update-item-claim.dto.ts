import { IsIn, IsISO8601, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { Transform } from 'class-transformer';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

/** Claimant can refine their proof while the claim is still pending. */
export class UpdateItemClaimDto {
  @Transform(trim)
  @IsString()
  @MinLength(15)
  @MaxLength(800)
  verificationProof: string;
}

/** Staff decision on a claim. */
export class ReviewItemClaimDto {
  @IsIn(['approved', 'rejected'])
  status: 'approved' | 'rejected';

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(300)
  reviewNote?: string;
}

/** Query for GET /item-claims/alerts?since=<ISO_TIMESTAMP> */
export class AlertsQueryDto {
  @IsOptional()
  @IsISO8601()
  since?: string;
}
