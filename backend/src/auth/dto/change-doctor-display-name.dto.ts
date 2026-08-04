import { IsString, IsNotEmpty, MinLength, MaxLength } from 'class-validator';

export class ChangeDoctorDisplayNameDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(100)
  displayName: string;
}
