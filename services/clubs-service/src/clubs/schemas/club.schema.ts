import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ClubCategory =
  | 'Technology'
  | 'Arts & Culture'
  | 'Sports'
  | 'Academic'
  | 'Community Service'
  | 'Entrepreneurship';

@Schema({ timestamps: true })
export class Club extends Document {
  @Prop({ required: true, unique: true, trim: true })
  name: string;

  @Prop({ required: true, trim: true })
  slug: string;

  @Prop({ required: true })
  description: string;

  @Prop({
    type: String,
    enum: ['Technology', 'Arts & Culture', 'Sports', 'Academic', 'Community Service', 'Entrepreneurship'],
    default: 'Academic',
  })
  category: ClubCategory;

  @Prop({ required: true })
  presidentName: string;

  @Prop({ required: true })
  contactEmail: string;

  @Prop({ default: 'Building G - Student Hub' })
  meetingLocation: string;

  @Prop({ default: 'Tuesdays 14:00' })
  meetingSchedule: string;

  @Prop({ default: 1 })
  memberCount: number;

  @Prop({ type: [String], default: [] })
  memberIds: string[];

  @Prop({ default: true })
  isActive: boolean;

  @Prop()
  createdByUserId?: string;
}

export const ClubSchema = SchemaFactory.createForClass(Club);
