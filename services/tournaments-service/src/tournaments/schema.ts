import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
@Schema({ timestamps: true, versionKey: false })
export class Tournament {
  @Prop({ required: true, trim: true }) name: string;
  @Prop({ required: true, enum: ['Football','Basketball','Volleyball','Padel'] }) sport: string;
  @Prop({ required: true, trim: true }) season: string;
  @Prop({ required: true, trim: true }) venue: string;
  @Prop({ required: true, trim: true }) description: string;
  @Prop({ required: true, enum: ['registration','active','finished'], default: 'registration' }) status: string;
  @Prop({ required: true, trim: true }) createdByUserId: string;
  @Prop({ trim: true }) linkedEventId: string;
  @Prop({ type: Object }) linkedEvent?: { title: string; location: string; startTime: string };
  @Prop({ default: false, index: true }) archived: boolean;
}
export const TournamentSchema = SchemaFactory.createForClass(Tournament);
