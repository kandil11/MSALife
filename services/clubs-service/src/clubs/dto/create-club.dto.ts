import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { ClubCategory } from '../schemas/club.schema';

export class CreateClubDto {
  @IsString()
  @MinLength(2)
  name: string;

  @IsString()
  @MinLength(10)
  description: string;

  @IsEnum(['Technology', 'Arts & Culture', 'Sports', 'Academic', 'Community Service', 'Entrepreneurship'])
  category: ClubCategory;

  @IsString()
  @MinLength(2)
  presidentName: string;

  @IsEmail()
  contactEmail: string;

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
