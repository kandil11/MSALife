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

export const DROPOFF_DESKS = [
  'Main Security Desk · Gate 1',
  'Library Help Desk',
  'Student Affairs · Building G',
  'Building D Reception',
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];
export type FoundItemStatus = 'unclaimed' | 'claimed';

@Schema({ timestamps: true, collection: 'found_items' })
export class FoundItem extends Document {
  @Prop({ required: true, trim: true })
  itemName: string;

  @Prop({ type: String, enum: ITEM_CATEGORIES, default: 'Other' })
  category: ItemCategory;

  @Prop({ required: true, trim: true })
  foundLocation: string;

  @Prop({ required: true })
  foundDate: Date;

  @Prop({ type: String, enum: DROPOFF_DESKS, required: true })
  dropoffDesk: string;

  @Prop({ default: '' })
  description: string;

  @Prop({ required: true, index: true })
  finderId: string;

  @Prop({ default: 'MSA student' })
  finderName: string;

  @Prop({ type: String, enum: ['unclaimed', 'claimed'], default: 'unclaimed', index: true })
  status: FoundItemStatus;

  @Prop()
  claimedAt?: Date;

  // Reference id only (owned by item-claims-service); never joined across databases
  @Prop()
  claimId?: string;

  @Prop({ default: false })
  isHighValue: boolean;

  @Prop({ type: Object, default: () => ({ status: 'skipped' }) })
  announcementSync: {
    status: 'synced' | 'fallback' | 'skipped' | 'pending';
    announcementId?: string;
    reason?: string;
    syncedAt?: string;
  };
}

export const FoundItemSchema = SchemaFactory.createForClass(FoundItem);
FoundItemSchema.index({ status: 1, foundDate: -1 });
