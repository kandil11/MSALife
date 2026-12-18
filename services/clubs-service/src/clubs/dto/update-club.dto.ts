import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { ClubCategory } from '../schemas/club.schema';

export class UpdateClubDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  name?: string;

  @IsOptional()
  @IsString()
  @MinLength(10)
  description?: string;

  @IsOptional()
  @IsEnum(['Technology', 'Arts & Culture', 'Sports', 'Academic', 'Community Service', 'Entrepreneurship'])
  category?: ClubCategory;

  @IsOptional()
  @IsString()
  presidentName?: string;

  @IsOptional()
  @IsEmail()
  contactEmail?: string;

  @IsOptional()
  @IsString()
  meetingLocation?: string;

  @IsOptional()
  @IsString()
  meetingSchedule?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
