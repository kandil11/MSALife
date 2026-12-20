import { IsString, Length, MaxLength, IsIn, IsOptional, IsMongoId, ValidateIf, IsArray, ArrayMaxSize, IsISO8601, IsInt, Min, Max } from 'class-validator';
import { Transform } from 'class-transformer';
export class CreateDto {
  @IsString() @Length(2,100) name: string;
  @IsMongoId() tournamentId: string;
  @IsString() @Length(2,100) faculty: string;
  @IsArray() @ArrayMaxSize(40) @IsString({each:true}) @Length(1,100,{each:true}) roster: string[];
}
export class UpdateDto {
  @ValidateIf((_,v)=>v!==undefined) @IsString() @Length(2,100) name?: string;
  @ValidateIf((_,v)=>v!==undefined) @IsString() @Length(2,100) faculty?: string;
  @ValidateIf((_,v)=>v!==undefined) @IsArray() @ArrayMaxSize(40) @IsString({each:true}) @Length(1,100,{each:true}) roster?: string[];
}
export class FilterDto {
  @Transform(({value}) => typeof value === 'string' ? value.toLowerCase() : value)
  @IsOptional() @IsMongoId() tournamentId?: string;
}
