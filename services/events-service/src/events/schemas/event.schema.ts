import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type EventStatus = 'upcoming' | 'ongoing' | 'completed' | 'cancelled';

@Schema({ timestamps: true })
export class CampusEvent extends Document {
  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ required: true })
  description: string;

  @Prop({ required: true })
  clubId: string;

  @Prop({ required: true, trim: true })
  clubName: string;

  @Prop({ required: true })
  location: string;

  @Prop({ required: true })
  startTime: Date;

  @Prop({ required: true })
  endTime: Date;

  @Prop({ required: true, min: 1, default: 50 })
  capacity: number;

  @Prop({ default: 0, min: 0 })
  rsvpCount: number;

  @Prop({ default: 'General' })
  category: string;

  @Prop({
    type: String,
    enum: ['upcoming', 'ongoing', 'completed', 'cancelled'],
    default: 'upcoming',
  })
  status: EventStatus;

  @Prop()
  createdByUserId?: string;

  @Prop({
    type: Object,
    default: () => ({ status: 'pending' }),
  })
  announcementSync: {
    status: 'synced' | 'fallback' | 'pending';
    announcementId?: string;
    reason?: string;
    syncedAt?: string;
  };
}

export const CampusEventSchema = SchemaFactory.createForClass(CampusEvent);
