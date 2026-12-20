import { IsString, Matches, MaxLength, IsMongoId, IsIn, ValidateIf } from 'class-validator';

export class UpdateAnnouncementDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Matches(/\S/)
  @MaxLength(300)
  title?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Matches(/\S/)
  @MaxLength(5000)
  body?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsIn(['normal', 'urgent'])
  priority?: string;
}
