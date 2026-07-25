import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { QueueService } from './queue.service';
import { CreateQueueDto } from './dto/create-queue.dto';
import { UpdateQueueDto } from './dto/update-queue.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '@prisma/client';

@Controller('queue')
@UseGuards(JwtAuthGuard)
export class QueueController {
  constructor(private queueService: QueueService) {}

  @Get()
  async getQueue() {
    const queue = await this.queueService.getQueue();
    return { data: queue, message: 'Queue fetched' };
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.COMPOUNDER)
  async addToQueue(@Body() dto: CreateQueueDto) {
    const entry = await this.queueService.addToQueue(dto);
    return { data: entry, message: 'Patient added to queue' };
  }

  @Post('call-next')
  @UseGuards(RolesGuard)
  @Roles(Role.DOCTOR)
  @HttpCode(HttpStatus.OK)
  async callNext() {
    const entry = await this.queueService.callNext();
    return { data: entry, message: 'Next patient called' };
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.COMPOUNDER, Role.DOCTOR)
  async updateQueue(@Param('id') id: string, @Body() dto: UpdateQueueDto) {
    const entry = await this.queueService.updateQueue(id, dto);
    return { data: entry, message: 'Queue updated' };
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.COMPOUNDER)
  async removeFromQueue(@Param('id') id: string) {
    await this.queueService.removeFromQueue(id);
    return { data: null, message: 'Removed from queue' };
  }
}
