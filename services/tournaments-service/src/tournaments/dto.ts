import { IsString, Length, MaxLength, IsIn, IsOptional, IsMongoId, ValidateIf, IsArray, ArrayMaxSize, IsISO8601, IsInt, Min, Max } from 'class-validator';
export const SPORTS = ['Football', 'Basketball', 'Volleyball', 'Padel'];
export const STATUSES = ['registration', 'active', 'finished'];
export class CreateDto {
  @IsString() @Length(2,100) name: string;
  @IsIn(SPORTS) sport: string;
  @IsString() @Length(1,100) season: string;
  @IsString() @Length(1,200) venue: string;
  @IsString() @MaxLength(1000) description: string;
  @IsOptional() @IsIn(STATUSES) status?: string;
  @IsOptional() @IsMongoId() linkedEventId?: string;
}
export class UpdateDto {
  @ValidateIf((_,v)=>v!==undefined) @IsString() @Length(2,100) name?: string;
  @ValidateIf((_,v)=>v!==undefined) @IsString() @Length(1,100) season?: string;
  @ValidateIf((_,v)=>v!==undefined) @IsString() @Length(1,200) venue?: string;
  @ValidateIf((_,v)=>v!==undefined) @IsString() @MaxLength(1000) description?: string;
  @ValidateIf((_,v)=>v!==undefined) @IsIn(STATUSES) status?: string;
  @ValidateIf((_,v)=>v!==undefined) @IsMongoId() linkedEventId?: string;
}
export class FilterDto {
  @IsOptional() @IsIn(SPORTS) sport?: string;
  @IsOptional() @IsIn(STATUSES) status?: string;
}
