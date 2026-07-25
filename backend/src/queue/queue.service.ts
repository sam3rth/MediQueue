import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateQueueDto } from './dto/create-queue.dto';
import { UpdateQueueDto } from './dto/update-queue.dto';
import { QueueGateway } from '../gateway/queue.gateway';
import { QueueStatus } from '@prisma/client';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class QueueService {
  constructor(
    private prisma: PrismaService,
    private queueGateway: QueueGateway,
  ) {}

  private getTodayDate(): string {
    const now = new Date();
    const yyyy = now.getUTCFullYear();
    const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(now.getUTCDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  async getQueue() {
    const today = this.getTodayDate();
    return this.prisma.queue.findMany({
      where: { queueDate: today },
      include: { patient: true },
      orderBy: { queueNumber: 'asc' },
    });
  }

  async addToQueue(dto: CreateQueueDto) {
    const patient = await this.prisma.patient.findUnique({
      where: { id: dto.patientId },
    });
    if (!patient) throw new NotFoundException('Patient not found');

    const today = this.getTodayDate();

    const lastEntry = await this.prisma.queue.findFirst({
      where: { queueDate: today },
      orderBy: { queueNumber: 'desc' },
    });

    const nextNumber = lastEntry ? lastEntry.queueNumber + 1 : 1;

    const entry = await this.prisma.queue.create({
      data: {
        patientId: dto.patientId,
        queueNumber: nextNumber,
        queueDate: today,
        status: QueueStatus.WAITING,
      },
      include: { patient: true },
    });

    this.queueGateway.emitQueueUpdated();
    return entry;
  }

  async updateQueue(id: string, dto: UpdateQueueDto) {
    const existing = await this.prisma.queue.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Queue entry not found');

    const entry = await this.prisma.queue.update({
      where: { id },
      data: dto,
      include: { patient: true },
    });

    if (dto.status === QueueStatus.COMPLETED) {
      this.queueGateway.emitQueueCompleted(entry);
    } else {
      this.queueGateway.emitQueueUpdated();
    }

    return entry;
  }

  async removeFromQueue(id: string) {
    const existing = await this.prisma.queue.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Queue entry not found');
    await this.prisma.queue.delete({ where: { id } });
    this.queueGateway.emitQueueUpdated();
    return { message: 'Removed from queue' };
  }

  async callNext() {
    const today = this.getTodayDate();
    const nextPatient = await this.prisma.queue.findFirst({
      where: { queueDate: today, status: QueueStatus.WAITING },
      orderBy: { queueNumber: 'asc' },
      include: { patient: true },
    });

    if (!nextPatient) {
      throw new BadRequestException('No waiting patients in queue');
    }

    const updated = await this.prisma.queue.update({
      where: { id: nextPatient.id },
      data: { status: QueueStatus.CALLED },
      include: { patient: true },
    });

    this.queueGateway.emitQueueCalled(updated);
    return updated;
  }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async resetDailyQueue() {
    // Queue resets automatically because new entries use today's date
    // This cron is a hook for future cleanup tasks if needed
    console.log('Daily queue reset check:', this.getTodayDate());
  }
}
