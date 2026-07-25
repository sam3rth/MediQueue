import { IsString, IsNotEmpty, MinLength, MaxLength } from 'class-validator';

export class ChangeCompounderPasswordDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  @MaxLength(100)
  newPassword: string;
}
