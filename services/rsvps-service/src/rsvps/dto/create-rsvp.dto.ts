import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class CreateRsvpDto {
  @IsString()
  eventId: string;

  @IsString()
  eventTitle: string;

  @IsString()
  clubName: string;

  @IsInt()
  @Min(1)
  eventCapacity: number;

  @IsOptional()
  @IsString()
  studentName?: string;

  @IsOptional()
  @IsString()
  studentEmail?: string;
}
