import { IsString, Length, MaxLength, IsIn, IsOptional, IsMongoId, ValidateIf, IsArray, ArrayMaxSize, IsISO8601, IsInt, Min, Max } from 'class-validator';
import { Transform } from 'class-transformer';
export const STATUSES = ['scheduled','live','final'];
export class CreateDto {
  @IsMongoId() tournamentId: string;
  @IsMongoId() homeTeamId: string;
  @IsMongoId() awayTeamId: string;
  @IsISO8601({strict:true}) kickoff: string;
}
export class UpdateDto {
  @IsInt() @Min(0) revision: number;
  @IsInt() @Min(0) @Max(999) homeScore: number;
  @IsInt() @Min(0) @Max(999) awayScore: number;
  @IsIn(STATUSES) status: string;
  @IsString() @MaxLength(40) period: string;
}
export class FilterDto {
  @Transform(({value}) => typeof value === 'string' ? value.toLowerCase() : value)
  @IsOptional() @IsMongoId() tournamentId?: string;
  @IsOptional() @IsIn(STATUSES) status?: string;
}
