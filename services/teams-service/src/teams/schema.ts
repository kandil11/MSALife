import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
@Schema({ timestamps: true, versionKey: false })
export class Team {
  @Prop({ required: true, trim: true }) name: string;
  @Prop({ required: true, trim: true, index: true }) tournamentId: string;
  @Prop({ required: true, trim: true }) tournamentName: string;
  @Prop({ required: true, trim: true }) captainId: string;
  @Prop({ required: true, trim: true }) faculty: string;
  @Prop({ type: [String], default: [] }) roster: string[];
  @Prop({ default: false, index: true }) archived: boolean;
}
export const TeamSchema = SchemaFactory.createForClass(Team);
