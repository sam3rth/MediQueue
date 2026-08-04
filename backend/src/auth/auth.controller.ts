import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Res,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ChangeCompounderPasswordDto } from './dto/change-compounder-password.dto';
import { AddCompounderDto } from './dto/add-compounder.dto';
import { ChangeCompounderUsernameDto } from './dto/change-compounder-username.dto';
import { ChangeDoctorDisplayNameDto } from './dto/change-doctor-display-name.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { JwtRefreshGuard } from './guards/jwt-refresh.guard';
import { RolesGuard } from './guards/roles.guard';
import { Roles } from './decorators/roles.decorator';
import { CurrentUser } from './decorators/current-user.decorator';
import { Role } from '@prisma/client';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.register(dto);
    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    const { refreshToken, ...rest } = result;
    return { data: rest, message: 'Registration successful' };
  }

  @Post('login')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.login(dto);
    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    const { refreshToken, ...rest } = result;
    return { data: rest, message: 'Login successful' };
  }

  @Post('refresh')
  @UseGuards(JwtRefreshGuard)
  @HttpCode(HttpStatus.OK)
  async refresh(
    @CurrentUser() user: any,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.refresh(user);
    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    const { refreshToken, ...rest } = result;
    return { data: rest, message: 'Token refreshed' };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie('refreshToken');
    return { data: null, message: 'Logged out successfully' };
  }

  // ── Legacy single-compounder endpoints (kept for SetupWizard) ──

  @Get('compounder')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR)
  async getCompounder(@CurrentUser() user: any) {
    const result = await this.authService.getCompounder(user.id);
    return { data: result, message: 'Compounder fetched' };
  }

  @Patch('change-compounder-password')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR)
  async changeCompounderPassword(
    @CurrentUser() user: any,
    @Body() dto: ChangeCompounderPasswordDto,
  ) {
    const result = await this.authService.changeCompounderPassword(user.id, dto);
    return { data: result, message: 'Compounder password updated' };
  }

  @Post('generate-compounder-password')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR)
  async generateCompounderPassword(@CurrentUser() user: any) {
    const result = await this.authService.generateRandomCompounderPassword(user.id);
    return { data: result, message: 'New password generated' };
  }

  // ── Doctor info ──

  @Get('doctor/info')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR)
  async getDoctorInfo(@CurrentUser() user: any) {
    const result = await this.authService.getDoctorInfo(user.id);
    return { data: result, message: 'Doctor info fetched' };
  }

  @Patch('doctor/display-name')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR)
  async changeDoctorDisplayName(
    @CurrentUser() user: any,
    @Body() dto: ChangeDoctorDisplayNameDto,
  ) {
    const result = await this.authService.changeDoctorDisplayName(user.id, dto);
    return { data: result, message: 'Display name updated' };
  }

  // ── Multi-compounder management ──

  @Get('compounders')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR)
  async getCompounders(@CurrentUser() user: any) {
    const result = await this.authService.getCompounders(user.id);
    return { data: result, message: 'Compounders fetched' };
  }

  @Post('compounders')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR)
  async addCompounder(@CurrentUser() user: any, @Body() dto: AddCompounderDto) {
    const result = await this.authService.addCompounder(user.id, dto);
    return { data: result, message: 'Compounder created' };
  }

  @Delete('compounders/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR)
  @HttpCode(HttpStatus.OK)
  async deleteCompounder(@CurrentUser() user: any, @Param('id') id: string) {
    const result = await this.authService.deleteCompounder(user.id, id);
    return { data: result, message: 'Compounder deleted' };
  }

  @Patch('compounders/:id/password')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR)
  async changeCompounderPasswordById(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: ChangeCompounderPasswordDto,
  ) {
    const result = await this.authService.changeCompounderPasswordById(user.id, id, dto);
    return { data: result, message: 'Compounder password updated' };
  }

  @Patch('compounders/:id/username')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DOCTOR)
  async changeCompounderUsernameById(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: ChangeCompounderUsernameDto,
  ) {
    const result = await this.authService.changeCompounderUsernameById(user.id, id, dto);
    return { data: result, message: 'Compounder username updated' };
  }
}
