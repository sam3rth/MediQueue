import { IsString, IsNotEmpty, MinLength, MaxLength } from 'class-validator';

export class ChangeCompounderUsernameDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(50)
  newUsername: string;
}
