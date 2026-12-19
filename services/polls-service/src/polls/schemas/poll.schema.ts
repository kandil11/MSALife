import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export const POLL_CATEGORIES = [
  'Student Union',
  'Academics',
  'Campus Facilities',
  'Events',
  'Food & Dining',
  'Clubs & Activities',
  'General',
] as const;
export type PollCategory = (typeof POLL_CATEGORIES)[number];

export type PollStatus = 'open' | 'closed';

export interface PollOption {
  optionId: string;
  label: string;
}

export interface LinkedEvent {
  eventId: string;
  status: 'linked' | 'fallback';
  title?: string;
  clubName?: string;
  startTime?: string;
  location?: string;
  reason?: string;
  syncedAt: string;
}

@Schema({ timestamps: true })
export class Poll extends Document {
  @Prop({ required: true, trim: true })
  question: string;

  @Prop({ default: '' })
  description: string;

  @Prop({ type: String, enum: POLL_CATEGORIES, default: 'General' })
  category: PollCategory;

  @Prop({
    type: [{ optionId: { type: String, required: true }, label: { type: String, required: true }, _id: false }],
    validate: [(v: PollOption[]) => v.length >= 2 && v.length <= 8, 'A poll needs 2–8 options'],
  })
  options: PollOption[];

  @Prop({ required: true })
  closesAt: Date;

  @Prop({ type: String, enum: ['open', 'closed'], default: 'open', index: true })
  status: PollStatus;

  @Prop()
  createdByUserId?: string;

  @Prop({ default: 'MSA Student Union' })
  createdByName: string;

  /** Teammate integration: snapshot of a Clubs & Events event this poll collects feedback for. */
  @Prop({ type: Object, default: null })
  linkedEvent: LinkedEvent | null;
}

export const PollSchema = SchemaFactory.createForClass(Poll);
PollSchema.index({ status: 1, closesAt: -1 });
