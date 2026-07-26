import { IsString, IsNotEmpty } from 'class-validator';

export class ConfirmResetDto {
  @IsString()
  @IsNotEmpty()
  resetId: string;

  @IsString()
  @IsNotEmpty()
  code: string;
}
