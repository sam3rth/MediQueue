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

  async create(dto: CreatePatientDto) {
    const patient = await this.prisma.patient.create({ data: dto });
    this.queueGateway.emitQueueUpdated();
    return patient;
  }

  async findAll() {
    return this.prisma.patient.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const patient = await this.prisma.patient.findUnique({ where: { id } });
    if (!patient) throw new NotFoundException('Patient not found');
    return patient;
  }

  async update(id: string, dto: UpdatePatientDto) {
    await this.findOne(id);
    const patient = await this.prisma.patient.update({ where: { id }, data: dto });
    this.queueGateway.emitQueueUpdated();
    return patient;
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.patient.delete({ where: { id } });
    this.queueGateway.emitQueueUpdated();
    return { message: 'Patient deleted' };
  }
}
