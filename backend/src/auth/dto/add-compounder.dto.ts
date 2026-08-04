import { IsString, IsNotEmpty, MinLength, MaxLength } from 'class-validator';

export class AddCompounderDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  @MaxLength(100)
  password: string;
}
