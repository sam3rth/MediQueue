import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { QueueGateway } from '../gateway/queue.gateway';

@Injectable()
export class PatientsService {
  constructor(
    private prisma: PrismaService,
    private queueGateway: QueueGateway,
  ) {}

  async create(dto: CreatePatientDto, doctorId: string) {
    const patient = await this.prisma.patient.create({
      data: {
        ...dto,
        doctorId,
      },
    });
    this.queueGateway.emitQueueUpdated(doctorId);
    return patient;
  }

  async findAll(doctorId: string) {
    return this.prisma.patient.findMany({
      where: { doctorId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, doctorId: string) {
    const patient = await this.prisma.patient.findFirst({
      where: { id, doctorId },
    });
    if (!patient) throw new NotFoundException('Patient not found');
    return patient;
  }

  async update(id: string, dto: UpdatePatientDto, doctorId: string) {
    await this.findOne(id, doctorId);
    const patient = await this.prisma.patient.update({
      where: { id },
      data: dto,
    });
    this.queueGateway.emitQueueUpdated(doctorId);
    return patient;
  }

  async remove(id: string, doctorId: string) {
    await this.findOne(id, doctorId);
    await this.prisma.patient.delete({ where: { id } });
    this.queueGateway.emitQueueUpdated(doctorId);
    return { message: 'Patient deleted' };
  }
}
