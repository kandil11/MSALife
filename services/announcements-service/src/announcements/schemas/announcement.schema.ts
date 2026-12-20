import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class Announcement {
  @Prop({ required: true, trim: true })
  title!: string;

  @Prop({ required: true, trim: true })
  body!: string;

  @Prop({ default: 'campus' })
  sourceService!: string;

  @Prop({ required: false })
  referenceEventId!: string;

  @Prop({ enum: ['normal', 'urgent'], default: 'normal' })
  priority!: string;

  @Prop({ required: true, trim: true })
  createdByUserId!: string;
}

export const AnnouncementSchema = SchemaFactory.createForClass(Announcement);
AnnouncementSchema.index({ createdAt: -1, _id: -1 });
