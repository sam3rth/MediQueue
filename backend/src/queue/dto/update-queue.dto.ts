import { IsEnum, IsOptional, IsInt, Min } from 'class-validator';
import { QueueStatus } from '@prisma/client';

export class UpdateQueueDto {
  @IsOptional()
  @IsEnum(QueueStatus)
  status?: QueueStatus;

  @IsOptional()
  @IsInt()
  @Min(1)
  queueNumber?: number;
}
