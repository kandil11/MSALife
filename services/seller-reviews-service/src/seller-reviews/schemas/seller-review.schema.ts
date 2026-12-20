import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true, versionKey: false })
export class SellerReview {
  @Prop({ required: true, index: true }) sellerId: string;
  @Prop({ required: true }) sellerName: string;
  @Prop({ required: true }) reviewerId: string;
  @Prop({ required: true }) reviewerName: string;
  @Prop({ required: true }) listingId: string;
  @Prop({ required: true, unique: true }) offerId: string;
  @Prop({ required: true }) listingTitle: string;
  @Prop({ required: true }) askingPrice: number;
  @Prop({ required: true, min: 1, max: 5 }) rating: number;
  @Prop({ default: '' }) comment: string;
}

export const SellerReviewSchema = SchemaFactory.createForClass(SellerReview);
