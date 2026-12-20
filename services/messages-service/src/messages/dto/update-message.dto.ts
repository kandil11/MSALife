import { IsString, Matches, MaxLength, IsMongoId, IsIn, ValidateIf } from 'class-validator';

export class UpdateMessageDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Matches(/\S/)
  @MaxLength(2000)
  content?: string;
}
