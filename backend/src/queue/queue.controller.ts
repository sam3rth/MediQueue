import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { QueueService } from './queue.service';
import { CreateQueueDto } from './dto/create-queue.dto';
import { UpdateQueueDto } from './dto/update-queue.dto';
import { ReorderQueueDto } from './dto/reorder-queue.dto';
import { ConfirmResetDto } from './dto/confirm-reset.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Role } from '@prisma/client';
import { getEffectiveDoctorId } from '../common/utils/doctor-context.util';

@Controller('queue')
@UseGuards(JwtAuthGuard)
export class QueueController {
  constructor(private queueService: QueueService) {}

  // ── Today's live queue ──────────────────────────────────────────────────────

  @Get()
  async getQueue(@CurrentUser() user: any) {
    const doctorId = getEffectiveDoctorId(user);
    const queue = await this.queueService.getQueue(doctorId);
    return { data: queue, message: 'Queue fetched' };
  }

  // ── Sessions (date tabs) ────────────────────────────────────────────────────

  @Get('sessions')
  async getSessions(@CurrentUser() user: any) {
    const doctorId = getEffectiveDoctorId(user);
    const sessions = await this.queueService.getSessions(doctorId);
    return { data: sessions, message: 'Sessions fetched' };
  }

  @Get('session/:sessionId')
  async getQueueForSession(
    @CurrentUser() user: any,
    @Param('sessionId') sessionId: string,
  ) {
    const doctorId = getEffectiveDoctorId(user);
    const queue = await this.queueService.getQueueForSession(sessionId, doctorId);
    return { data: queue, message: 'Historical queue fetched' };
  }

  // ── Patient search ──────────────────────────────────────────────────────────

  @Get('search')
  async searchPatients(@CurrentUser() user: any, @Query('q') q: string) {
    const doctorId = getEffectiveDoctorId(user);
    const results = await this.queueService.searchPatients(doctorId, q ?? '');
    return { data: results, message: 'Search complete' };
  }

  // ── Mutations (today only) ──────────────────────────────────────────────────

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.COMPOUNDER, Role.DOCTOR)
  async addToQueue(@CurrentUser() user: any, @Body() dto: CreateQueueDto) {
    const doctorId = getEffectiveDoctorId(user);
    const entry = await this.queueService.addToQueue(dto, doctorId);
    return { data: entry, message: 'Patient added to queue' };
  }

  @Post('emergency')
  @UseGuards(RolesGuard)
  @Roles(Role.COMPOUNDER, Role.DOCTOR)
  async addEmergencyToQueue(@CurrentUser() user: any, @Body() dto: CreateQueueDto) {
    const doctorId = getEffectiveDoctorId(user);
    const entry = await this.queueService.addEmergencyToQueue(dto, doctorId);
    return { data: entry, message: 'Emergency patient added to queue' };
  }

  @Patch('reorder')
  @UseGuards(RolesGuard)
  @Roles(Role.COMPOUNDER, Role.DOCTOR)
  @HttpCode(HttpStatus.OK)
  async reorderQueuePatch(@CurrentUser() user: any, @Body() dto: ReorderQueueDto) {
    const doctorId = getEffectiveDoctorId(user);
    const entry = await this.queueService.reorderEntry(dto, doctorId);
    return { data: entry, message: 'Queue reordered' };
  }

  @Post('reorder')
  @UseGuards(RolesGuard)
  @Roles(Role.COMPOUNDER, Role.DOCTOR)
  @HttpCode(HttpStatus.OK)
  async reorderQueue(@CurrentUser() user: any, @Body() dto: ReorderQueueDto) {
    const doctorId = getEffectiveDoctorId(user);
    const entry = await this.queueService.reorderEntry(dto, doctorId);
    return { data: entry, message: 'Queue reordered' };
  }

  @Post('call-next')
  @UseGuards(RolesGuard)
  @Roles(Role.DOCTOR)
  @HttpCode(HttpStatus.OK)
  async callNext(@CurrentUser() user: any) {
    const doctorId = getEffectiveDoctorId(user);
    const entry = await this.queueService.callNext(doctorId);
    return { data: entry, message: 'Next patient called' };
  }

  @Post('request-reset')
  @UseGuards(RolesGuard)
  @Roles(Role.DOCTOR)
  @HttpCode(HttpStatus.OK)
  async requestReset(@CurrentUser() user: any) {
    const doctorId = getEffectiveDoctorId(user);
    const result = await this.queueService.requestResetCode(doctorId);
    return { data: result, message: 'Reset code generated' };
  }

  @Post('confirm-reset')
  @UseGuards(RolesGuard)
  @Roles(Role.DOCTOR)
  @HttpCode(HttpStatus.OK)
  async confirmReset(@CurrentUser() user: any, @Body() dto: ConfirmResetDto) {
    const doctorId = getEffectiveDoctorId(user);
    const result = await this.queueService.confirmReset(dto.resetId, dto.code, doctorId);
    return { data: result, message: 'Queue reset confirmed' };
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.COMPOUNDER, Role.DOCTOR)
  async updateQueue(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: UpdateQueueDto,
  ) {
    const doctorId = getEffectiveDoctorId(user);
    const entry = await this.queueService.updateQueue(id, dto, doctorId);
    return { data: entry, message: 'Queue updated' };
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.COMPOUNDER)
  async removeFromQueue(@CurrentUser() user: any, @Param('id') id: string) {
    const doctorId = getEffectiveDoctorId(user);
    await this.queueService.removeFromQueue(id, doctorId);
    return { data: null, message: 'Removed from queue' };
  }
}
