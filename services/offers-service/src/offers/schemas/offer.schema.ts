import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

export const OFFER_DECISIONS = ['accepted', 'rejected'] as const;

@Schema({ timestamps: true, versionKey: false })
export class Offer {
  @Prop({ required: true }) listingId: string;
  @Prop({ required: true }) listingTitle: string;
  @Prop({ required: true }) askingPrice: number;
  @Prop({ required: true, index: true }) sellerId: string;
  @Prop({ required: true }) sellerName: string;
  @Prop({ required: true, index: true }) buyerId: string;
  @Prop({ required: true }) buyerName: string;
  @Prop({ required: true, min: 0.01 }) offerAmountEgp: number;
  @Prop({ default: '' }) message: string;
  @Prop({ enum: ['pending', ...OFFER_DECISIONS], default: 'pending' }) status: string;
  @Prop({ required: true, immutable: true }) submittedAmountEgp: number;
  @Prop({ default: false }) listingNotified: boolean;
}

export const OfferSchema = SchemaFactory.createForClass(Offer);
OfferSchema.index({ listingId: 1 }, {
  unique: true,
  partialFilterExpression: { status: 'accepted' },
});
OfferSchema.index({ listingId: 1, buyerId: 1 }, {
  unique: true,
  partialFilterExpression: { status: 'pending' },
});
