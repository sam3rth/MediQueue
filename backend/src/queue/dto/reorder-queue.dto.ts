import { IsString, IsNotEmpty, IsNumber } from 'class-validator';

export class ReorderQueueDto {
  @IsString()
  @IsNotEmpty()
  entryId: string;

  @IsNumber()
  newSortOrder: number;
}
