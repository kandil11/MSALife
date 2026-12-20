import { IsString, Matches, MaxLength, IsMongoId, IsIn, ValidateIf } from 'class-validator';

export class CreateAnnouncementDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(300)
  title!: string;

  @IsString()
  @Matches(/\S/)
  @MaxLength(5000)
  body!: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Matches(/\S/)
  @MaxLength(100)
  sourceService?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsMongoId()
  referenceEventId?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsIn(['normal', 'urgent'])
  priority?: string;
}
