import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class Vote extends Document {
  @Prop({ required: true, index: true })
  pollId: string;

  @Prop({ required: true, index: true })
  userId: string;

  @Prop({ required: true })
  optionId: string;

  /** Snapshot of the chosen option's label at voting time. */
  @Prop({ required: true })
  optionLabel: string;
}

export const VoteSchema = SchemaFactory.createForClass(Vote);
/** One vote per student per poll — enforced by MongoDB itself. */
VoteSchema.index({ pollId: 1, userId: 1 }, { unique: true });
