import { IsString, IsNotEmpty } from 'class-validator';

export class CreateQueueDto {
  @IsString()
  @IsNotEmpty()
  patientId: string;
}
