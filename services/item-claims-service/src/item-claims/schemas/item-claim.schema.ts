import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ClaimStatus = 'pending' | 'approved' | 'rejected';
export type ClaimEvent = 'submitted' | 'updated' | 'approved' | 'rejected';

@Schema({ timestamps: true, collection: 'item_claims' })
export class ItemClaim extends Document {
  // Reference to found_items_db — stored as a plain string, never populated/joined.
  @Prop({ required: true, index: true })
  foundItemId: string;

  // ---- Snapshots of the found item (decoupling rule: no reads of found_items_db) ----
  @Prop({ required: true, trim: true })
  itemName: string;

  @Prop({ default: 'Other' })
  itemCategory: string;

  @Prop({ default: '' })
  foundLocation: string;

  @Prop({ default: '' })
  dropoffDesk: string;

  @Prop({ index: true })
  finderId?: string;

  /** 'verified' = copied from found-items-service over HTTP; 'client' = supplied by the form (fallback). */
  @Prop({ type: String, enum: ['verified', 'client'], default: 'client' })
  snapshotSource: 'verified' | 'client';

  // ---- Claimant (snapshot from the JWT) ----
  @Prop({ required: true, index: true })
  claimantId: string;

  @Prop({ default: 'MSA student' })
  claimantName: string;

  @Prop({ default: '' })
  claimantEmail: string;

  @Prop({ required: true })
  verificationProof: string;

  @Prop({ type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true })
  status: ClaimStatus;

  /** What last happened to this claim — drives the short-polling alert feed. */
  @Prop({ type: String, enum: ['submitted', 'updated', 'approved', 'rejected'], default: 'submitted' })
  lastEvent: ClaimEvent;

  @Prop({ default: '' })
  reviewNote: string;

  @Prop()
  reviewedById?: string;

  @Prop()
  reviewedByName?: string;

  @Prop()
  reviewedAt?: Date;

  @Prop({ type: Object, default: () => ({ status: 'not-needed' }) })
  foundItemSync: {
    status: 'synced' | 'fallback' | 'not-needed';
    reason?: string;
    syncedAt?: string;
  };

  createdAt?: Date;
  updatedAt?: Date;
}

export const ItemClaimSchema = SchemaFactory.createForClass(ItemClaim);

// Short-polling query path: "everything that changed since <timestamp>"
ItemClaimSchema.index({ updatedAt: 1 });
// One open claim per student per item
ItemClaimSchema.index(
  { foundItemId: 1, claimantId: 1 },
  { unique: true, partialFilterExpression: { status: 'pending' } },
);
