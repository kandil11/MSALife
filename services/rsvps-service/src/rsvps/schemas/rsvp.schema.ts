import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type RsvpStatus = 'confirmed' | 'cancelled';

@Schema({ timestamps: true })
export class Rsvp extends Document {
  @Prop({ required: true, index: true })
  eventId: string;

  @Prop({ required: true })
  eventTitle: string;

  @Prop({ required: true })
  clubName: string;

  @Prop({ required: true, min: 1 })
  eventCapacity: number;

  @Prop({ required: true, index: true })
  userId: string;

  @Prop({ required: true })
  studentName: string;

  @Prop({ required: true })
  studentEmail: string;

  @Prop({
    type: String,
    enum: ['confirmed', 'cancelled'],
    default: 'confirmed',
  })
  status: RsvpStatus;
}

export const RsvpSchema = SchemaFactory.createForClass(Rsvp);
RsvpSchema.index({ eventId: 1, userId: 1 }, { unique: true });
