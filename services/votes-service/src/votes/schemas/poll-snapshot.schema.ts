import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

/**
 * Local, denormalised copy of a poll owned by polls-service.
 * Lives in polls_votes_db so votes-service never queries polls_db.
 */
@Schema({ timestamps: true, collection: 'poll_snapshots' })
export class PollSnapshot extends Document {
  @Prop({ required: true, unique: true })
  pollId: string;

  @Prop({ required: true })
  question: string;

  @Prop({
    type: [{ optionId: { type: String, required: true }, label: { type: String, required: true }, _id: false }],
    default: [],
  })
  options: { optionId: string; label: string }[];

  @Prop({ required: true })
  closesAt: Date;

  @Prop({ type: String, enum: ['open', 'closed'], default: 'open' })
  status: 'open' | 'closed';

  /** Monotonic counter bumped on every vote / snapshot change — drives long polling. */
  @Prop({ default: 0 })
  version: number;
}

export const PollSnapshotSchema = SchemaFactory.createForClass(PollSnapshot);
