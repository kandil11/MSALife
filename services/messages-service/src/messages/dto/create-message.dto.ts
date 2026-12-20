import { IsString, Matches, MaxLength, IsMongoId, IsIn, ValidateIf } from 'class-validator';

export class CreateMessageDto {
  @IsMongoId()
  channelId!: string;

  @IsString()
  @Matches(/\S/)
  @MaxLength(2000)
  content!: string;
}
