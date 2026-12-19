import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export const ITEM_CATEGORIES = [
  'Electronics',
  'Phones',
  'ID & Cards',
  'Wallets & Bags',
  'Keys',
  'Books & Stationery',
  'Clothing',
  'Accessories',
  'Other',
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];
export type LostReportStatus = 'open' | 'resolved';

@Schema({ timestamps: true, collection: 'lost_reports' })
export class LostReport extends Document {
  @Prop({ required: true, trim: true })
  itemName: string;

  @Prop({ type: String, enum: ITEM_CATEGORIES, default: 'Other' })
  category: ItemCategory;

  @Prop({ required: true, trim: true })
  lastSeenLocation: string;

  @Prop({ required: true })
  lostDate: Date;

  @Prop({ default: '' })
  description: string;

  @Prop({ default: '' })
  contactHint: string;

  @Prop({ required: true, index: true })
  reporterId: string;

  // Snapshot of the reporter's display name from the JWT (no call to the auth DB)
  @Prop({ default: 'MSA student' })
  reporterName: string;

  @Prop({ type: String, enum: ['open', 'resolved'], default: 'open', index: true })
  status: LostReportStatus;

  @Prop()
  resolvedAt?: Date;
}

export const LostReportSchema = SchemaFactory.createForClass(LostReport);
LostReportSchema.index({ status: 1, lostDate: -1 });
