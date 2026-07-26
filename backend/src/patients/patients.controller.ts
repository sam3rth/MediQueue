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
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Role } from '@prisma/client';
import { getEffectiveDoctorId } from '../common/utils/doctor-context.util';

@Controller('patients')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PatientsController {
  constructor(private patientsService: PatientsService) {}

  @Post()
  @Roles(Role.COMPOUNDER, Role.DOCTOR)
  async create(@CurrentUser() user: any, @Body() dto: CreatePatientDto) {
    const doctorId = getEffectiveDoctorId(user);
    const patient = await this.patientsService.create(dto, doctorId);
    return { data: patient, message: 'Patient created' };
  }

  @Get()
  async findAll(@CurrentUser() user: any) {
    const doctorId = getEffectiveDoctorId(user);
    const patients = await this.patientsService.findAll(doctorId);
    return { data: patients, message: 'Patients fetched' };
  }

  @Get(':id')
  async findOne(@CurrentUser() user: any, @Param('id') id: string) {
    const doctorId = getEffectiveDoctorId(user);
    const patient = await this.patientsService.findOne(id, doctorId);
    return { data: patient, message: 'Patient fetched' };
  }

  @Patch(':id')
  @Roles(Role.COMPOUNDER)
  async update(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: UpdatePatientDto,
  ) {
    const doctorId = getEffectiveDoctorId(user);
    const patient = await this.patientsService.update(id, dto, doctorId);
    return { data: patient, message: 'Patient updated' };
  }

  @Delete(':id')
  @Roles(Role.COMPOUNDER)
  async remove(@CurrentUser() user: any, @Param('id') id: string) {
    const doctorId = getEffectiveDoctorId(user);
    await this.patientsService.remove(id, doctorId);
    return { data: null, message: 'Patient deleted' };
  }
}
