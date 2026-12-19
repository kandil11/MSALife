import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export const DEPARTMENTS = [
  'Academics',
  'Campus Facilities',
  'Food Court',
  'Transportation',
  'IT & Wi-Fi',
  'Library',
  'Student Life',
  'Other',
] as const;
export type Department = (typeof DEPARTMENTS)[number];

export const SUGGESTION_STATUSES = ['submitted', 'under-review', 'implemented'] as const;
export type SuggestionStatus = (typeof SUGGESTION_STATUSES)[number];

@Schema({ timestamps: true })
export class Suggestion extends Document {
  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ required: true })
  body: string;

  @Prop({ type: String, enum: DEPARTMENTS, default: 'Other', index: true })
  department: Department;

  @Prop({ default: 0, min: 0 })
  upvotes: number;

  @Prop({ type: [String], default: [], select: false })
  upvoterIds: string[];

  @Prop({ type: String, enum: SUGGESTION_STATUSES, default: 'submitted', index: true })
  status: SuggestionStatus;

  @Prop({ required: true })
  authorUserId: string;

  /** Display name; "Anonymous student" when the author chose to stay anonymous. */
  @Prop({ default: 'Anonymous student' })
  authorName: string;

  @Prop({ default: false })
  isAnonymous: boolean;

  /** Optional reply from the Student Union / campus admin when moderating. */
  @Prop({ default: '' })
  adminResponse: string;
}

export const SuggestionSchema = SchemaFactory.createForClass(Suggestion);
SuggestionSchema.index({ upvotes: -1, createdAt: -1 });
