import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { PatientsService } from './patients.service';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '@prisma/client';

@Controller('patients')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PatientsController {
  constructor(private patientsService: PatientsService) {}

  @Post()
  @Roles(Role.COMPOUNDER)
  async create(@Body() dto: CreatePatientDto) {
    const patient = await this.patientsService.create(dto);
    return { data: patient, message: 'Patient created' };
  }

  @Get()
  async findAll() {
    const patients = await this.patientsService.findAll();
    return { data: patients, message: 'Patients fetched' };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const patient = await this.patientsService.findOne(id);
    return { data: patient, message: 'Patient fetched' };
  }

  @Patch(':id')
  @Roles(Role.COMPOUNDER)
  async update(@Param('id') id: string, @Body() dto: UpdatePatientDto) {
    const patient = await this.patientsService.update(id, dto);
    return { data: patient, message: 'Patient updated' };
  }

  @Delete(':id')
  @Roles(Role.COMPOUNDER)
  async remove(@Param('id') id: string) {
    await this.patientsService.remove(id);
    return { data: null, message: 'Patient deleted' };
  }
}
