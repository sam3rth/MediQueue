import { IsEnum, IsOptional } from 'class-validator';
import { QueueStatus } from '@prisma/client';

export class UpdateQueueDto {
  @IsOptional()
  @IsEnum(QueueStatus)
  status?: QueueStatus;
}
