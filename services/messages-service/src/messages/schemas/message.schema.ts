import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class Message {
  @Prop({ required: true, trim: true })
  channelId!: string;

  @Prop({ required: true, trim: true })
  content!: string;

  @Prop({ required: true, trim: true })
  senderId!: string;

  @Prop({ required: true, trim: true })
  senderName!: string;
}

export const MessageSchema = SchemaFactory.createForClass(Message);
MessageSchema.index({ channelId: 1, createdAt: -1, _id: -1 });
