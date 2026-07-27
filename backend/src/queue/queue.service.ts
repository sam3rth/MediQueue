import {
  Injectable,
  NotFoundException,
  BadRequestException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateQueueDto } from './dto/create-queue.dto';
import { UpdateQueueDto } from './dto/update-queue.dto';
import { ReorderQueueDto } from './dto/reorder-queue.dto';
import { QueueGateway } from '../gateway/queue.gateway';
import { QueueStatus } from '@prisma/client';

interface ResetCodeEntry {
  code: string;
  expiresAt: number;
}

@Injectable()
export class QueueService {
  private readonly logger = new Logger(QueueService.name);
  private readonly resetCodes = new Map<string, ResetCodeEntry>();
  private readonly activeSessionPromises = new Map<string, Promise<any>>();

  constructor(
    private prisma: PrismaService,
    private queueGateway: QueueGateway,
  ) {}

  /**
   * Returns the currently active queue session for the specified doctor, creating one if none exists.
   */
  private async getOrCreateActiveSession(doctorId: string) {
    if (this.activeSessionPromises.has(doctorId)) {
      return this.activeSessionPromises.get(doctorId)!;
    }

    const sessionPromise = (async () => {
      let session = await this.prisma.queueSession.findFirst({
        where: { doctorId, isActive: true },
      });

      if (!session) {
        session = await this.prisma.queueSession.create({
          data: {
            doctorId,
            isActive: true,
            counter: {
              create: { currentNumber: 0 },
            },
          },
        });
      }
      return session;
    })();

    this.activeSessionPromises.set(doctorId, sessionPromise);

    try {
      const session = await sessionPromise;
      return session;
    } finally {
      this.activeSessionPromises.delete(doctorId);
    }
  }

  /**
   * Atomically increments the queue counter for the given session and returns the new number.
   */
  private async getNextQueueNumber(sessionId: string): Promise<number> {
    try {
      const result = await this.prisma.$queryRaw<{ currentNumber: number }[]>`
        UPDATE "QueueCounter"
        SET "currentNumber" = "currentNumber" + 1, "updatedAt" = NOW()
        WHERE "sessionId" = ${sessionId}
        RETURNING "currentNumber"
      `;

      if (!result || result.length === 0) {
        throw new InternalServerErrorException(
          'Failed to allocate queue number: counter not found for session',
        );
      }

      return Number(result[0].currentNumber);
    } catch (error) {
      if (error instanceof InternalServerErrorException) throw error;
      this.logger.error('Atomic queue number allocation failed', error);
      throw new InternalServerErrorException(
        'Failed to allocate queue number. Please try again.',
      );
    }
  }

  async getQueue(doctorId: string) {
    const session = await this.getOrCreateActiveSession(doctorId);
    return this.prisma.queue.findMany({
      where: { sessionId: session.id },
      include: { patient: true },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async addToQueue(dto: CreateQueueDto, doctorId: string) {
    const patient = await this.prisma.patient.findFirst({
      where: { id: dto.patientId, doctorId },
    });
    if (!patient) throw new NotFoundException('Patient not found');

    const session = await this.getOrCreateActiveSession(doctorId);
    const queueNumber = await this.getNextQueueNumber(session.id);

    // Assign sortOrder = queueNumber * 1000 to leave gaps for reordering/emergency inserts
    const sortOrder = queueNumber * 1000;

    const entry = await this.prisma.queue.create({
      data: {
        patientId: dto.patientId,
        queueNumber,
        sortOrder,
        sessionId: session.id,
        status: QueueStatus.WAITING,
      },
      include: { patient: true },
    });

    this.queueGateway.emitQueueUpdated(doctorId);
    return this.getQueueEntry(entry.id);
  }

  async addEmergencyToQueue(dto: CreateQueueDto, doctorId: string) {
    const patient = await this.prisma.patient.findFirst({
      where: { id: dto.patientId, doctorId },
    });
    if (!patient) throw new NotFoundException('Patient not found');

    const session = await this.getOrCreateActiveSession(doctorId);
    const sortOrder = await this.calculateEmergencySortOrder(session.id);

    const entry = await this.prisma.queue.create({
      data: {
        patientId: dto.patientId,
        sortOrder,
        isEmergency: true,
        sessionId: session.id,
        status: QueueStatus.WAITING,
      },
      include: { patient: true },
    });

    this.queueGateway.emitQueueUpdated(doctorId);
    return this.getQueueEntry(entry.id);
  }

  private getQueueEntry(id: string) {
    return this.prisma.queue.findUniqueOrThrow({
      where: { id },
      include: { patient: true },
    });
  }

  private async calculateEmergencySortOrder(sessionId: string): Promise<number> {
    const allEntries = await this.prisma.queue.findMany({
      where: { sessionId },
      orderBy: { sortOrder: 'asc' },
    });

    const calledEntry = allEntries.find((e) => e.status === QueueStatus.CALLED);

    if (!calledEntry) {
      const waitingEntries = allEntries.filter((e) => e.status === QueueStatus.WAITING);
      if (waitingEntries.length === 0) {
        return 1000;
      }
      const frontEmergencies: typeof waitingEntries = [];
      for (const entry of waitingEntries) {
        if (entry.isEmergency) {
          frontEmergencies.push(entry);
        } else {
          break;
        }
      }

      if (frontEmergencies.length > 0) {
        const lastEmergency = frontEmergencies[frontEmergencies.length - 1];
        const nextNormalIdx = allEntries.indexOf(lastEmergency) + 1;
        const nextEntry = allEntries[nextNormalIdx];
        if (nextEntry) {
          return (lastEmergency.sortOrder + nextEntry.sortOrder) / 2;
        }
        return lastEmergency.sortOrder + 500;
      }

      const firstWaiting = waitingEntries[0];
      return firstWaiting.sortOrder / 2;
    }

    const calledIdx = allEntries.indexOf(calledEntry);
    const afterCalled = allEntries.slice(calledIdx + 1);

    const emergencyBlock: typeof afterCalled = [];
    for (const entry of afterCalled) {
      if (entry.isEmergency && entry.status === QueueStatus.WAITING) {
        emergencyBlock.push(entry);
      } else {
        break;
      }
    }

    if (emergencyBlock.length > 0) {
      const lastEmergency = emergencyBlock[emergencyBlock.length - 1];
      const lastEmergencyIdx = allEntries.indexOf(lastEmergency);
      const nextEntry = allEntries[lastEmergencyIdx + 1];
      if (nextEntry) {
        return (lastEmergency.sortOrder + nextEntry.sortOrder) / 2;
      }
      return lastEmergency.sortOrder + 500;
    }

    const firstAfterCalled = afterCalled[0];
    if (firstAfterCalled) {
      return (calledEntry.sortOrder + firstAfterCalled.sortOrder) / 2;
    }
    return calledEntry.sortOrder + 500;
  }

  async reorderEntry(dto: ReorderQueueDto, doctorId: string) {
    const session = await this.getOrCreateActiveSession(doctorId);
    const existing = await this.prisma.queue.findFirst({
      where: { id: dto.entryId, sessionId: session.id },
    });
    if (!existing) throw new NotFoundException('Queue entry not found in active session');

    const entry = await this.prisma.queue.update({
      where: { id: dto.entryId },
      data: { sortOrder: dto.newSortOrder },
      include: { patient: true },
    });

    await this.maybeRebalanceSortOrders(session.id);
    this.queueGateway.emitQueueReordered(doctorId);
    return this.getQueueEntry(entry.id);
  }

  private async maybeRebalanceSortOrders(sessionId: string) {
    const entries = await this.prisma.queue.findMany({
      where: { sessionId },
      orderBy: { sortOrder: 'asc' },
    });

    if (entries.length < 2) return;

    let needsRebalance = false;
    for (let i = 1; i < entries.length; i++) {
      const gap = entries[i].sortOrder - entries[i - 1].sortOrder;
      if (Math.abs(gap) < 1e-6) {
        needsRebalance = true;
        break;
      }
    }

    if (!needsRebalance) return;

    this.logger.log(`Rebalancing sortOrder for session ${sessionId}`);
    const updates = entries.map((entry, idx) =>
      this.prisma.queue.update({
        where: { id: entry.id },
        data: { sortOrder: (idx + 1) * 1000 },
      }),
    );
    await this.prisma.$transaction(updates);
  }

  async updateQueue(id: string, dto: UpdateQueueDto, doctorId: string) {
    const session = await this.getOrCreateActiveSession(doctorId);
    const existing = await this.prisma.queue.findFirst({
      where: { id, sessionId: session.id },
    });
    if (!existing) throw new NotFoundException('Queue entry not found in active session');

    const entry = await this.prisma.queue.update({
      where: { id },
      data: dto,
      include: { patient: true },
    });

    if (dto.status === QueueStatus.COMPLETED) {
      this.queueGateway.emitQueueCompleted(doctorId, entry);
    } else {
      this.queueGateway.emitQueueUpdated(doctorId);
    }

    return this.getQueueEntry(entry.id);
  }

  async removeFromQueue(id: string, doctorId: string) {
    const session = await this.getOrCreateActiveSession(doctorId);
    const existing = await this.prisma.queue.findFirst({
      where: { id, sessionId: session.id },
    });
    if (!existing) throw new NotFoundException('Queue entry not found in active session');

    await this.prisma.queue.delete({ where: { id } });
    this.queueGateway.emitQueueUpdated(doctorId);
    return { message: 'Removed from queue' };
  }

  async callNext(doctorId: string) {
    const session = await this.getOrCreateActiveSession(doctorId);
    const nextPatient = await this.prisma.queue.findFirst({
      where: { sessionId: session.id, status: QueueStatus.WAITING },
      orderBy: { sortOrder: 'asc' },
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

    const renumberedEntry = await this.getQueueEntry(updated.id);
    this.queueGateway.emitQueueCalled(doctorId, renumberedEntry);
    return renumberedEntry;
  }

  async requestResetCode(doctorId: string): Promise<{ resetId: string; code: string }> {
    const code = String(Math.floor(100 + Math.random() * 900));
    const resetId = `reset_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    this.resetCodes.set(resetId, {
      code,
      expiresAt: Date.now() + 60_000,
    });

    for (const [key, entry] of this.resetCodes) {
      if (entry.expiresAt < Date.now()) {
        this.resetCodes.delete(key);
      }
    }

    return { resetId, code };
  }

  async confirmReset(resetId: string, code: string, doctorId: string) {
    const entry = this.resetCodes.get(resetId);

    if (!entry) {
      throw new BadRequestException('Reset request expired or invalid. Please try again.');
    }

    if (entry.expiresAt < Date.now()) {
      this.resetCodes.delete(resetId);
      throw new BadRequestException('Reset code has expired. Please request a new one.');
    }

    if (entry.code !== code) {
      throw new BadRequestException('Incorrect confirmation code.');
    }

    this.resetCodes.delete(resetId);

    const currentSession = await this.prisma.queueSession.findFirst({
      where: { doctorId, isActive: true },
    });

    if (currentSession) {
      await this.prisma.queueSession.update({
        where: { id: currentSession.id },
        data: { isActive: false, closedAt: new Date() },
      });
    }

    const newSession = await this.prisma.queueSession.create({
      data: {
        doctorId,
        isActive: true,
        counter: {
          create: { currentNumber: 0 },
        },
      },
    });

    this.queueGateway.emitQueueReset(doctorId);
    return { message: 'Queue has been reset', sessionId: newSession.id };
  }
}
