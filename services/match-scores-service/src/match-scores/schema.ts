import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
@Schema({ timestamps: true, versionKey: false })
export class MatchScore {
  @Prop({ required: true, trim: true, index: true }) tournamentId: string;
  @Prop({ required: true, trim: true }) tournamentName: string;
  @Prop({ required: true, trim: true }) homeTeamId: string;
  @Prop({ required: true, trim: true }) awayTeamId: string;
  @Prop({ required: true, trim: true }) homeTeamName: string;
  @Prop({ required: true, trim: true }) awayTeamName: string;
  @Prop({ required: true, trim: true }) sport: string;
  @Prop({ required: true, trim: true }) updatedByUserId: string;
  @Prop({ required: true }) kickoff: Date;
  @Prop({ default: 0, min: 0, max: 999 }) homeScore: number;
  @Prop({ default: 0, min: 0, max: 999 }) awayScore: number;
  @Prop({ default: 'scheduled', enum: ['scheduled','live','final'] }) status: string;
  @Prop({ default: '' }) period: string;
  @Prop({ default: 0 }) revision: number;
  @Prop({ default: false, index: true }) archived: boolean;
}
export const MatchScoreSchema = SchemaFactory.createForClass(MatchScore);
