import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ChannelDocument = HydratedDocument<Channel>;

@Schema({ timestamps: true })
export class Channel {
  @Prop({ required: true, trim: true })
  name!: string;

  @Prop({ required: true, trim: true })
  topic!: string;

  @Prop({ default: 'All', trim: true })
  faculty!: string;

  @Prop({ default: true })
  isPublic!: boolean;

  @Prop({ default: 0, min: 0 })
  memberCount!: number;
}

export const ChannelSchema = SchemaFactory.createForClass(Channel);