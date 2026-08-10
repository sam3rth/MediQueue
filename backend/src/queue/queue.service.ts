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

/** Returns today's date as YYYY-MM-DD in UTC */
function getTodayDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Returns the cutoff date string 6 days before today (inclusive retention boundary) */
function getCutoffDate(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 6);
  return d.toISOString().slice(0, 10);
}

const MAX_RETAINED_DAYS = 6;

@Injectable()
export class QueueService {
  private readonly logger = new Logger(QueueService.name);
  private readonly resetCodes = new Map<string, ResetCodeEntry>();
  /** Deduplicates concurrent session creation requests, keyed by `${doctorId}:${date}` */
  private readonly activeSessionPromises = new Map<string, Promise<any>>();

  constructor(
    private prisma: PrismaService,
    private queueGateway: QueueGateway,
  ) {}

  // ── Session Helpers ─────────────────────────────────────────────────────────

  /**
   * Returns the queue session for the given doctor + date, creating one if none exists.
   * Handles concurrent requests via a promise deduplication map.
   */
  private async getOrCreateSessionForDate(doctorId: string, date: string) {
    const key = `${doctorId}:${date}`;

    if (this.activeSessionPromises.has(key)) {
      return this.activeSessionPromises.get(key)!;
    }

    const sessionPromise = (async () => {
      let session = await this.prisma.queueSession.findUnique({
        where: { doctorId_date: { doctorId, date } },
      });

      if (!session) {
        try {
          session = await this.prisma.queueSession.create({
            data: {
              doctorId,
              date,
              isActive: true,
              counter: { create: { currentNumber: 0 } },
            },
          });
        } catch (err: any) {
          // P2002 = unique constraint violation — another request created it first
          if (err?.code === 'P2002') {
            session = await this.prisma.queueSession.findUniqueOrThrow({
              where: { doctorId_date: { doctorId, date } },
            });
          } else {
            throw err;
          }
        }
      }

      return session;
    })();

    this.activeSessionPromises.set(key, sessionPromise);
    try {
      return await sessionPromise;
    } finally {
      this.activeSessionPromises.delete(key);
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

  // ── Purge ───────────────────────────────────────────────────────────────────

  /**
   * 1. Deletes QueueSessions (+ their Queue entries via cascade) older than MAX_RETAINED_DAYS.
   * 2. Then deletes Patient profiles belonging to this doctor that have zero remaining
   *    queue entries — meaning their last visit was in a now-deleted session.
   *
   * Called automatically (non-blocking) on getSessions() at each dashboard load.
   */
  async purgeOldSessions(doctorId: string): Promise<void> {
    const cutoff = getCutoffDate();

    // Step 1: delete old sessions (cascade removes their Queue rows too)
    try {
      const deletedSessions = await this.prisma.queueSession.deleteMany({
        where: {
          doctorId,
          date: { not: null, lt: cutoff },
        },
      });
      if (deletedSessions.count > 0) {
        this.logger.log(
          `Purged ${deletedSessions.count} old session(s) for doctor ${doctorId} (cutoff: ${cutoff})`,
        );
      }
    } catch (err) {
      this.logger.error('Failed to purge old sessions', err);
      return;
    }

    // Step 2: delete patients with no remaining queue entries
    try {
      const deletedPatients = await this.prisma.patient.deleteMany({
        where: {
          doctorId,
          queues: { none: {} },
        },
      });
      if (deletedPatients.count > 0) {
        this.logger.log(
          `Purged ${deletedPatients.count} orphaned patient profile(s) for doctor ${doctorId}`,
        );
      }
    } catch (err) {
      this.logger.error('Failed to purge orphaned patients', err);
    }
  }

  /**
   * Automatically marks any remaining WAITING or CALLED patients from past days as ABSENT.
   * When transitioning to a new day, past waiting entries become ABSENT.
   */
  async markPastWaitingPatientsAsAbsent(doctorId: string): Promise<void> {
    const today = getTodayDate();
    try {
      const result = await this.prisma.queue.updateMany({
        where: {
          session: {
            doctorId,
            date: { not: null, lt: today },
          },
          status: { in: [QueueStatus.WAITING, QueueStatus.CALLED] },
        },
        data: {
          status: QueueStatus.ABSENT,
        },
      });
      if (result.count > 0) {
        this.logger.log(
          `Marked ${result.count} leftover patient(s) from previous days as ABSENT for doctor ${doctorId}`,
        );
      }
    } catch (err) {
      this.logger.error('Failed to mark past waiting patients as absent', err);
    }
  }

  // ── Sessions List ───────────────────────────────────────────────────────────

  /**
   * Returns up to 7 sessions (today + up to 6 previous days), newest first.
   * Also triggers purge of sessions older than the retention window and marks past waiting patients absent.
   */
  async getSessions(doctorId: string) {
    // Run purge in background (non-blocking for the response)
    this.purgeOldSessions(doctorId).catch(() => {});

    // Automatically transition leftover waiting patients from past days to ABSENT
    await this.markPastWaitingPatientsAsAbsent(doctorId).catch(() => {});

    // Ensure today's session exists so it always appears as the first tab
    const today = getTodayDate();
    await this.getOrCreateSessionForDate(doctorId, today);

    return this.prisma.queueSession.findMany({
      where: {
        doctorId,
        date: { not: null },
      },
      orderBy: { date: 'desc' },
      take: 7,
      select: { id: true, date: true, isActive: true, createdAt: true },
    });
  }

  // ── Queue Reads ─────────────────────────────────────────────────────────────

  /** Returns today's live queue (default for the dashboard). */
  async getQueue(doctorId: string) {
    const session = await this.getOrCreateSessionForDate(doctorId, getTodayDate());
    return this.prisma.queue.findMany({
      where: { sessionId: session.id },
      include: { patient: true },
      orderBy: { sortOrder: 'asc' },
    });
  }

  /**
   * Returns the queue for a specific session (historical view).
   * Verifies the session belongs to the requesting doctor.
   */
  async getQueueForSession(sessionId: string, doctorId: string) {
    const session = await this.prisma.queueSession.findFirst({
      where: { id: sessionId, doctorId },
    });
    if (!session) throw new NotFoundException('Session not found');

    // If viewing a historical session, ensure past waiting patients are marked ABSENT
    const today = getTodayDate();
    if (session.date && session.date < today) {
      await this.prisma.queue.updateMany({
        where: {
          sessionId: session.id,
          status: { in: [QueueStatus.WAITING, QueueStatus.CALLED] },
        },
        data: {
          status: QueueStatus.ABSENT,
        },
      });
    }

    return this.prisma.queue.findMany({
      where: { sessionId: session.id },
      include: { patient: true },
      orderBy: { sortOrder: 'asc' },
    });
  }

  // ── Patient Search ──────────────────────────────────────────────────────────

  /**
   * Full-text search across the doctor's patients by name or phone.
   * Results include the most-recent visit date, sorted newest first.
   */
  async searchPatients(doctorId: string, query: string) {
    if (!query || query.trim().length === 0) return [];

    const patients = await this.prisma.patient.findMany({
      where: {
        doctorId,
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { phone: { contains: query, mode: 'insensitive' } },
        ],
      },
      include: {
        queues: {
          include: { session: { select: { date: true } } },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      take: 30,
    });

    return patients
      .map((p) => ({
        id: p.id,
        name: p.name,
        phone: p.phone,
        age: p.age,
        gender: p.gender,
        lastVisit:
          p.queues[0]?.session?.date ??
          p.queues[0]?.createdAt?.toISOString().slice(0, 10) ??
          null,
      }))
      .sort((a, b) => {
        if (!a.lastVisit) return 1;
        if (!b.lastVisit) return -1;
        return b.lastVisit.localeCompare(a.lastVisit);
      });
  }

  // ── Queue Writes ────────────────────────────────────────────────────────────

  async addToQueue(dto: CreateQueueDto, doctorId: string) {
    const patient = await this.prisma.patient.findFirst({
      where: { id: dto.patientId, doctorId },
    });
    if (!patient) throw new NotFoundException('Patient not found');

    const session = await this.getOrCreateSessionForDate(doctorId, getTodayDate());
    const queueNumber = await this.getNextQueueNumber(session.id);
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

    const session = await this.getOrCreateSessionForDate(doctorId, getTodayDate());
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
    const waitingEntries = await this.prisma.queue.findMany({
      where: { sessionId, status: QueueStatus.WAITING },
      orderBy: { sortOrder: 'asc' },
    });

    // If there are 2 or more waiting patients, insert below the 2nd waiting patient
    if (waitingEntries.length >= 2) {
      const secondWaiting = waitingEntries[1];
      const thirdWaiting = waitingEntries[2];
      if (thirdWaiting) {
        return (secondWaiting.sortOrder + thirdWaiting.sortOrder) / 2;
      }
      return secondWaiting.sortOrder + 1000;
    }

    // If there is only 1 waiting patient, insert below that 1 waiting patient
    if (waitingEntries.length === 1) {
      return waitingEntries[0].sortOrder + 1000;
    }

    // If there are 0 waiting patients, check if there is a CALLED patient
    const calledEntry = await this.prisma.queue.findFirst({
      where: { sessionId, status: QueueStatus.CALLED },
    });

    if (calledEntry) {
      return calledEntry.sortOrder + 1000;
    }

    return 1000;
  }

  async reorderEntry(dto: ReorderQueueDto, doctorId: string) {
    const session = await this.getOrCreateSessionForDate(doctorId, getTodayDate());
    const existing = await this.prisma.queue.findFirst({
      where: { id: dto.entryId, sessionId: session.id },
    });
    if (!existing) throw new NotFoundException('Queue entry not found in today\'s session');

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
      if (Math.abs(entries[i].sortOrder - entries[i - 1].sortOrder) < 1e-6) {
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
    const session = await this.getOrCreateSessionForDate(doctorId, getTodayDate());
    const existing = await this.prisma.queue.findFirst({
      where: { id, sessionId: session.id },
    });
    if (!existing) throw new NotFoundException('Queue entry not found in today\'s session');

    // If a patient is currently CALLED, prevent marking as absent
    if (existing.status === QueueStatus.CALLED && dto.status === QueueStatus.ABSENT) {
      throw new BadRequestException('Cannot mark a currently called patient as absent');
    }

    let updateData: any = { ...dto };

    // Re-admitting an ABSENT patient back to WAITING
    if (existing.status === QueueStatus.ABSENT && dto.status === QueueStatus.WAITING) {
      const sortOrder = await this.calculateEmergencySortOrder(session.id);
      updateData = {
        status: QueueStatus.WAITING,
        isReAdmitted: true,
        queueNumber: null,
        sortOrder,
      };
    }

    const entry = await this.prisma.queue.update({
      where: { id },
      data: updateData,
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
    const session = await this.getOrCreateSessionForDate(doctorId, getTodayDate());
    const existing = await this.prisma.queue.findFirst({
      where: { id, sessionId: session.id },
    });
    if (!existing) throw new NotFoundException('Queue entry not found in today\'s session');

    if (existing.status === QueueStatus.CALLED) {
      throw new BadRequestException('Cannot delete a patient who is currently being served');
    }

    await this.prisma.queue.delete({ where: { id } });
    this.queueGateway.emitQueueUpdated(doctorId);
    return { message: 'Removed from queue' };
  }

  async callNext(doctorId: string) {
    const session = await this.getOrCreateSessionForDate(doctorId, getTodayDate());

    // Check if there is already a patient currently CALLED (being served)
    const currentServing = await this.prisma.queue.findFirst({
      where: { sessionId: session.id, status: QueueStatus.CALLED },
    });

    if (currentServing) {
      throw new BadRequestException(
        'A patient is currently being served. Please mark them as completed before calling the next patient.'
      );
    }

    const nextPatient = await this.prisma.queue.findFirst({
      where: { sessionId: session.id, status: QueueStatus.WAITING },
      orderBy: { sortOrder: 'asc' },
      include: { patient: true },
    });

    if (!nextPatient) throw new BadRequestException('No waiting patients in queue');

    const updated = await this.prisma.queue.update({
      where: { id: nextPatient.id },
      data: { status: QueueStatus.CALLED },
      include: { patient: true },
    });

    const renumberedEntry = await this.getQueueEntry(updated.id);
    this.queueGateway.emitQueueCalled(doctorId, renumberedEntry);
    return renumberedEntry;
  }

  // ── Reset ───────────────────────────────────────────────────────────────────

  async requestResetCode(doctorId: string): Promise<{ resetId: string; code: string }> {
    const code = String(Math.floor(100 + Math.random() * 900));
    const resetId = `reset_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    this.resetCodes.set(resetId, {
      code,
      expiresAt: Date.now() + 60_000,
    });

    for (const [key, entry] of this.resetCodes) {
      if (entry.expiresAt < Date.now()) this.resetCodes.delete(key);
    }

    return { resetId, code };
  }

  /**
   * Resets today's queue in-place:
   * Deletes all entries and resets the counter to 0.
   * The session itself is preserved (same ID) to maintain the date-wise record.
   */
  async confirmReset(resetId: string, code: string, doctorId: string) {
    const entry = this.resetCodes.get(resetId);

    if (!entry) throw new BadRequestException('Reset request expired or invalid. Please try again.');

    if (entry.expiresAt < Date.now()) {
      this.resetCodes.delete(resetId);
      throw new BadRequestException('Reset code has expired. Please request a new one.');
    }

    if (entry.code !== code) throw new BadRequestException('Incorrect confirmation code.');

    this.resetCodes.delete(resetId);

    const today = getTodayDate();
    const session = await this.getOrCreateSessionForDate(doctorId, today);

    // Delete all entries for today's session
    await this.prisma.queue.deleteMany({ where: { sessionId: session.id } });

    // Reset the counter to 0
    await this.prisma.queueCounter.update({
      where: { sessionId: session.id },
      data: { currentNumber: 0 },
    });

    this.queueGateway.emitQueueReset(doctorId);
    return { message: 'Queue has been reset', sessionId: session.id };
  }
}
