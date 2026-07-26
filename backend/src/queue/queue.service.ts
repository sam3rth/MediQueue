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
  private activeSessionPromise: Promise<any> | null = null;

  constructor(
    private prisma: PrismaService,
    private queueGateway: QueueGateway,
  ) {}

  /**
   * Returns the currently active queue session, creating one if none exists.
   */
  private async getOrCreateActiveSession() {
    if (this.activeSessionPromise) {
      return this.activeSessionPromise;
    }

    this.activeSessionPromise = (async () => {
      let session = await this.prisma.queueSession.findFirst({
        where: { isActive: true },
      });

      if (!session) {
        session = await this.prisma.queueSession.create({
          data: {
            isActive: true,
            counter: {
              create: { currentNumber: 0 },
            },
          },
        });
      }
      return session;
    })();

    try {
      const session = await this.activeSessionPromise;
      return session;
    } finally {
      this.activeSessionPromise = null;
    }
  }

  /**
   * Atomically increments the queue counter for the given session and returns the new number.
   * Uses a raw SQL UPDATE ... RETURNING to guarantee no two concurrent calls get the same number.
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

  async getQueue() {
    const session = await this.getOrCreateActiveSession();
    return this.prisma.queue.findMany({
      where: { sessionId: session.id },
      include: { patient: true },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async addToQueue(dto: CreateQueueDto) {
    const patient = await this.prisma.patient.findUnique({
      where: { id: dto.patientId },
    });
    if (!patient) throw new NotFoundException('Patient not found');

    const session = await this.getOrCreateActiveSession();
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

    this.queueGateway.emitQueueUpdated();
    return entry;
  }

  async addEmergencyToQueue(dto: CreateQueueDto) {
    const patient = await this.prisma.patient.findUnique({
      where: { id: dto.patientId },
    });
    if (!patient) throw new NotFoundException('Patient not found');

    const session = await this.getOrCreateActiveSession();
    const queueNumber = await this.getNextQueueNumber(session.id);

    // Calculate the correct sortOrder for emergency insertion
    const sortOrder = await this.calculateEmergencySortOrder(session.id);

    const entry = await this.prisma.queue.create({
      data: {
        patientId: dto.patientId,
        queueNumber,
        sortOrder,
        isEmergency: true,
        sessionId: session.id,
        status: QueueStatus.WAITING,
      },
      include: { patient: true },
    });

    this.queueGateway.emitQueueUpdated();
    return entry;
  }

  /**
   * Calculates the correct sortOrder for an emergency patient.
   * Emergency patients are inserted:
   * 1. Right after the CALLED patient (or at the very front if none is CALLED)
   * 2. After any existing emergency patients that are already ahead of normal patients
   */
  private async calculateEmergencySortOrder(sessionId: string): Promise<number> {
    const allEntries = await this.prisma.queue.findMany({
      where: { sessionId },
      orderBy: { sortOrder: 'asc' },
    });

    const calledEntry = allEntries.find((e) => e.status === QueueStatus.CALLED);

    if (!calledEntry) {
      // No one being served — insert at the very front
      const waitingEntries = allEntries.filter((e) => e.status === QueueStatus.WAITING);
      if (waitingEntries.length === 0) {
        return 1000; // Queue is empty
      }
      // Find existing emergency patients at the front of the waiting list
      const frontEmergencies: typeof waitingEntries = [];
      for (const entry of waitingEntries) {
        if (entry.isEmergency) {
          frontEmergencies.push(entry);
        } else {
          break;
        }
      }

      if (frontEmergencies.length > 0) {
        // Insert after the last emergency, before the first normal patient
        const lastEmergency = frontEmergencies[frontEmergencies.length - 1];
        const nextNormalIdx = allEntries.indexOf(lastEmergency) + 1;
        const nextEntry = allEntries[nextNormalIdx];
        if (nextEntry) {
          return (lastEmergency.sortOrder + nextEntry.sortOrder) / 2;
        }
        return lastEmergency.sortOrder + 500;
      }

      // No existing emergencies — insert before the first waiting patient
      const firstWaiting = waitingEntries[0];
      return firstWaiting.sortOrder / 2;
    }

    // Someone is being served — find entries after the called patient
    const calledIdx = allEntries.indexOf(calledEntry);
    const afterCalled = allEntries.slice(calledIdx + 1);

    // Find existing emergency patients right after the called patient
    const emergencyBlock: typeof afterCalled = [];
    for (const entry of afterCalled) {
      if (entry.isEmergency && entry.status === QueueStatus.WAITING) {
        emergencyBlock.push(entry);
      } else {
        break;
      }
    }

    if (emergencyBlock.length > 0) {
      // Insert after the last emergency in the block
      const lastEmergency = emergencyBlock[emergencyBlock.length - 1];
      const lastEmergencyIdx = allEntries.indexOf(lastEmergency);
      const nextEntry = allEntries[lastEmergencyIdx + 1];
      if (nextEntry) {
        return (lastEmergency.sortOrder + nextEntry.sortOrder) / 2;
      }
      return lastEmergency.sortOrder + 500;
    }

    // No existing emergencies after called — insert right after the called patient
    const firstAfterCalled = afterCalled[0];
    if (firstAfterCalled) {
      return (calledEntry.sortOrder + firstAfterCalled.sortOrder) / 2;
    }
    return calledEntry.sortOrder + 500;
  }

  async reorderEntry(dto: ReorderQueueDto) {
    const existing = await this.prisma.queue.findUnique({
      where: { id: dto.entryId },
    });
    if (!existing) throw new NotFoundException('Queue entry not found');

    const entry = await this.prisma.queue.update({
      where: { id: dto.entryId },
      data: { sortOrder: dto.newSortOrder },
      include: { patient: true },
    });

    // Check if rebalancing is needed (gap too small)
    const session = await this.getOrCreateActiveSession();
    await this.maybeRebalanceSortOrders(session.id);

    this.queueGateway.emitQueueReordered();
    return entry;
  }

  /**
   * If sortOrder gaps become too small, rebalance all entries with even spacing.
   */
  private async maybeRebalanceSortOrders(sessionId: string) {
    const entries = await this.prisma.queue.findMany({
      where: { sessionId },
      orderBy: { sortOrder: 'asc' },
    });

    if (entries.length < 2) return;

    // Check if any adjacent gap is too small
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
    const session = await this.getOrCreateActiveSession();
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

    this.queueGateway.emitQueueCalled(updated);
    return updated;
  }

  /**
   * Generates a 3-digit confirmation code for queue reset.
   * Returns { resetId, code } to display to the user.
   */
  async requestResetCode(): Promise<{ resetId: string; code: string }> {
    const code = String(Math.floor(100 + Math.random() * 900));
    const resetId = `reset_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    this.resetCodes.set(resetId, {
      code,
      expiresAt: Date.now() + 60_000, // 60 seconds TTL
    });

    // Clean up expired codes
    for (const [key, entry] of this.resetCodes) {
      if (entry.expiresAt < Date.now()) {
        this.resetCodes.delete(key);
      }
    }

    return { resetId, code };
  }

  /**
   * Confirms queue reset with the provided code. If valid, closes the current
   * session (entries preserved) and starts a fresh one.
   */
  async confirmReset(resetId: string, code: string) {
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

    // Code is valid — clean up
    this.resetCodes.delete(resetId);

    // Close current session and create a new one
    const currentSession = await this.prisma.queueSession.findFirst({
      where: { isActive: true },
    });

    if (currentSession) {
      await this.prisma.queueSession.update({
        where: { id: currentSession.id },
        data: { isActive: false, closedAt: new Date() },
      });
    }

    // Create new session with counter
    const newSession = await this.prisma.queueSession.create({
      data: {
        isActive: true,
        counter: {
          create: { currentNumber: 0 },
        },
      },
    });

    this.queueGateway.emitQueueReset();
    return { message: 'Queue has been reset', sessionId: newSession.id };
  }
}
