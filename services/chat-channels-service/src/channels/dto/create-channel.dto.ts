import {
  IsString,
  IsBoolean,
  IsInt,
  Matches,
  Min,
  ValidateIf,
} from 'class-validator';

export class CreateChannelDto {
  @IsString()
  @Matches(/\S/)
  name!: string;

  @IsString()
  @Matches(/\S/)
  topic!: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Matches(/\S/)
  faculty?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  isPublic?: boolean;

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(0)
  memberCount?: number;
}