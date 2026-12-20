import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

export const CATEGORIES = ['Textbooks', 'Electronics', 'Supplies'] as const;
export const CONDITIONS = ['New', 'Like new', 'Good', 'Fair'] as const;
export const LISTING_STATUSES = ['available', 'sold'] as const;

@Schema({ _id: false })
class LatestOffer {
  @Prop({ required: true }) offerId: string;
  @Prop({ required: true }) offerAmountEgp: number;
  @Prop({ required: true }) receivedAt: Date;
}

@Schema({ timestamps: true, versionKey: false })
export class Listing {
  @Prop({ required: true, trim: true }) title: string;
  @Prop({ required: true, trim: true }) description: string;
  @Prop({ required: true, enum: CATEGORIES }) category: string;
  @Prop({ required: true, min: 0.01 }) priceEgp: number;
  @Prop({ required: true, enum: CONDITIONS }) condition: string;
  @Prop({ required: true, index: true }) sellerId: string;
  @Prop({ required: true }) sellerName: string;
  @Prop({ enum: LISTING_STATUSES, default: 'available' }) status: string;
  @Prop({ type: SchemaFactory.createForClass(LatestOffer), select: false }) latestOffer?: LatestOffer;
  @Prop({ default: 0 }) offerCount: number;
  @Prop({ type: [String], select: false, default: [] }) receivedOfferIds: string[];
}

export const ListingSchema = SchemaFactory.createForClass(Listing);
ListingSchema.index({ status: 1, category: 1, createdAt: -1 });
