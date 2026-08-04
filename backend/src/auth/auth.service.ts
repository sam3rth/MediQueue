import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ChangeCompounderPasswordDto } from './dto/change-compounder-password.dto';
import { AddCompounderDto } from './dto/add-compounder.dto';
import { ChangeCompounderUsernameDto } from './dto/change-compounder-username.dto';
import { ChangeDoctorDisplayNameDto } from './dto/change-doctor-display-name.dto';
import { generateBirdPassword } from '../common/utils/password-generator.util';
import { Role } from '@prisma/client';

const SALT_ROUNDS = 12;
const MAX_COMPOUNDERS = 5;

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({
      where: { username: dto.username },
    });
    if (existing) {
      throw new ConflictException('Username already taken');
    }

    const compUsername = `${dto.username}_c1`;
    const existingComp = await this.prisma.user.findUnique({
      where: { username: compUsername },
    });
    if (existingComp) {
      throw new ConflictException('Username already taken');
    }

    const doctorHash = await bcrypt.hash(dto.password, SALT_ROUNDS);
    const compPlainPassword = generateBirdPassword();
    const compHash = await bcrypt.hash(compPlainPassword, SALT_ROUNDS);

    const [doctor, compounder] = await this.prisma.$transaction(async (tx) => {
      const doc = await tx.user.create({
        data: {
          username: dto.username,
          passwordHash: doctorHash,
          role: Role.DOCTOR,
        },
      });
      const comp = await tx.user.create({
        data: {
          username: compUsername,
          passwordHash: compHash,
          plainPassword: compPlainPassword,
          role: Role.COMPOUNDER,
          doctorId: doc.id,
        },
      });
      return [doc, comp];
    });

    const tokens = this.generateTokens(doctor);

    return {
      doctor: { id: doctor.id, username: doctor.username, role: doctor.role },
      compounder: { id: compounder.id, username: compounder.username, role: compounder.role },
      compoundPassword: compPlainPassword,
      ...tokens,
    };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { username: dto.username },
    });
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const isValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isValid) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const tokens = this.generateTokens(user);
    return {
      user: { id: user.id, username: user.username, role: user.role, doctorId: user.doctorId },
      ...tokens,
    };
  }

  async refresh(user: any) {
    const tokens = this.generateTokens(user);
    return tokens;
  }

  // ── Legacy single-compounder helpers (kept for SetupWizard compatibility) ──

  async getCompounder(doctorId: string) {
    const compounder = await this.prisma.user.findFirst({
      where: { doctorId },
      orderBy: { createdAt: 'asc' },
      select: { id: true, username: true, role: true, createdAt: true },
    });
    if (!compounder) {
      throw new NotFoundException('Compounder not found');
    }
    return compounder;
  }

  async changeCompounderPassword(doctorId: string, dto: ChangeCompounderPasswordDto) {
    const compounder = await this.prisma.user.findFirst({
      where: { doctorId },
      orderBy: { createdAt: 'asc' },
    });
    if (!compounder) {
      throw new NotFoundException('Compounder not found');
    }
    const newHash = await bcrypt.hash(dto.newPassword, SALT_ROUNDS);
    await this.prisma.user.update({
      where: { id: compounder.id },
      data: { passwordHash: newHash, plainPassword: dto.newPassword },
    });
    return { username: compounder.username, newPassword: dto.newPassword };
  }

  async generateRandomCompounderPassword(doctorId: string) {
    const compounder = await this.prisma.user.findFirst({
      where: { doctorId },
      orderBy: { createdAt: 'asc' },
    });
    if (!compounder) {
      throw new NotFoundException('Compounder not found');
    }
    const newPlain = generateBirdPassword();
    const newHash = await bcrypt.hash(newPlain, SALT_ROUNDS);
    await this.prisma.user.update({
      where: { id: compounder.id },
      data: { passwordHash: newHash },
    });
    return { username: compounder.username, newPassword: newPlain };
  }

  // ── Multi-compounder management ──

  async getCompounders(doctorId: string) {
    return this.prisma.user.findMany({
      where: { doctorId },
      orderBy: { createdAt: 'asc' },
      select: { id: true, username: true, role: true, createdAt: true, plainPassword: true },
    });
  }

  async addCompounder(doctorId: string, dto: AddCompounderDto) {
    const existing = await this.prisma.user.findMany({
      where: { doctorId },
      orderBy: { createdAt: 'asc' },
    });

    if (existing.length >= MAX_COMPOUNDERS) {
      throw new BadRequestException(`Maximum of ${MAX_COMPOUNDERS} compounders allowed per doctor`);
    }

    // Find the doctor's username to build the new compounder username
    const doctor = await this.prisma.user.findUnique({ where: { id: doctorId } });
    if (!doctor) throw new NotFoundException('Doctor not found');

    // Determine next available suffix (_c1 through _c5)
    const usedSuffixes = existing.map((c) => c.username);
    let nextIndex: number | null = null;
    for (let i = 1; i <= MAX_COMPOUNDERS; i++) {
      const candidate = `${doctor.username}_c${i}`;
      if (!usedSuffixes.includes(candidate)) {
        nextIndex = i;
        break;
      }
    }

    // If all numbered slots are taken (e.g. due to custom renames), use length+1
    if (nextIndex === null) {
      nextIndex = existing.length + 1;
    }

    const newUsername = `${doctor.username}_c${nextIndex}`;

    // Ensure username is globally unique
    const taken = await this.prisma.user.findUnique({ where: { username: newUsername } });
    if (taken) {
      throw new ConflictException(`Username ${newUsername} is already taken`);
    }

    const hash = await bcrypt.hash(dto.password, SALT_ROUNDS);
    const compounder = await this.prisma.user.create({
      data: {
        username: newUsername,
        passwordHash: hash,
        plainPassword: dto.password,
        role: Role.COMPOUNDER,
        doctorId,
      },
    });

    return { id: compounder.id, username: compounder.username, role: compounder.role, createdAt: compounder.createdAt, plainPassword: dto.password };
  }

  async deleteCompounder(doctorId: string, compounderId: string) {
    const compounders = await this.prisma.user.findMany({
      where: { doctorId },
      orderBy: { createdAt: 'asc' },
    });

    if (compounders.length === 0) {
      throw new NotFoundException('Compounder not found');
    }

    const target = compounders.find((c) => c.id === compounderId);
    if (!target) {
      throw new NotFoundException('Compounder not found or does not belong to this doctor');
    }

    // The first compounder (oldest by createdAt) is the default and cannot be deleted
    const defaultCompounder = compounders[0];
    if (target.id === defaultCompounder.id) {
      throw new ForbiddenException('The default compounder cannot be deleted');
    }

    await this.prisma.user.delete({ where: { id: compounderId } });
    return { message: 'Compounder deleted' };
  }

  async changeCompounderPasswordById(
    doctorId: string,
    compounderId: string,
    dto: ChangeCompounderPasswordDto,
  ) {
    const compounder = await this.prisma.user.findFirst({
      where: { id: compounderId, doctorId },
    });
    if (!compounder) {
      throw new NotFoundException('Compounder not found or does not belong to this doctor');
    }
    const newHash = await bcrypt.hash(dto.newPassword, SALT_ROUNDS);
    await this.prisma.user.update({
      where: { id: compounderId },
      data: { passwordHash: newHash, plainPassword: dto.newPassword },
    });
    return { username: compounder.username, plainPassword: dto.newPassword, message: 'Password updated' };
  }

  async changeCompounderUsernameById(
    doctorId: string,
    compounderId: string,
    dto: ChangeCompounderUsernameDto,
  ) {
    const compounder = await this.prisma.user.findFirst({
      where: { id: compounderId, doctorId },
    });
    if (!compounder) {
      throw new NotFoundException('Compounder not found or does not belong to this doctor');
    }

    // Check new username is not taken
    const taken = await this.prisma.user.findUnique({ where: { username: dto.newUsername } });
    if (taken && taken.id !== compounderId) {
      throw new ConflictException('Username already taken');
    }

    const updated = await this.prisma.user.update({
      where: { id: compounderId },
      data: { username: dto.newUsername },
    });
    return { id: updated.id, username: updated.username, message: 'Username updated' };
  }

  async changeDoctorDisplayName(doctorId: string, dto: ChangeDoctorDisplayNameDto) {
    const doctor = await this.prisma.user.findUnique({ where: { id: doctorId } });
    if (!doctor) throw new NotFoundException('Doctor not found');

    const updated = await this.prisma.user.update({
      where: { id: doctorId },
      data: { displayName: dto.displayName },
    });
    return { displayName: updated.displayName, message: 'Display name updated' };
  }

  async getDoctorInfo(doctorId: string) {
    const doctor = await this.prisma.user.findUnique({
      where: { id: doctorId },
      select: { id: true, username: true, displayName: true, role: true },
    });
    if (!doctor) throw new NotFoundException('Doctor not found');
    return doctor;
  }

  private generateTokens(user: any) {
    const payload = { sub: user.id, username: user.username, role: user.role };
    const accessToken = this.jwtService.sign(payload, {
      secret: process.env.JWT_SECRET || 'default-secret',
      expiresIn: (process.env.JWT_EXPIRES_IN || '15m') as any,
    });
    const refreshToken = this.jwtService.sign(payload, {
      secret: process.env.JWT_REFRESH_SECRET || 'default-refresh-secret',
      expiresIn: (process.env.JWT_REFRESH_EXPIRES_IN || '7d') as any,
    });
    return { accessToken, refreshToken };
  }
}
