import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ChangeCompounderPasswordDto } from './dto/change-compounder-password.dto';
import { generateBirdPassword } from '../common/utils/password-generator.util';
import { Role } from '@prisma/client';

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

    const compUsername = `${dto.username}_c`;
    const existingComp = await this.prisma.user.findUnique({
      where: { username: compUsername },
    });
    if (existingComp) {
      throw new ConflictException('Username already taken');
    }

    const SALT_ROUNDS = 12;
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

  async getCompounder(doctorId: string) {
    const compounder = await this.prisma.user.findFirst({
      where: { doctorId },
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
    });
    if (!compounder) {
      throw new NotFoundException('Compounder not found');
    }
    const SALT_ROUNDS = 12;
    const newHash = await bcrypt.hash(dto.newPassword, SALT_ROUNDS);
    await this.prisma.user.update({
      where: { id: compounder.id },
      data: { passwordHash: newHash },
    });
    return { username: compounder.username, newPassword: dto.newPassword };
  }

  async generateRandomCompounderPassword(doctorId: string) {
    const compounder = await this.prisma.user.findFirst({
      where: { doctorId },
    });
    if (!compounder) {
      throw new NotFoundException('Compounder not found');
    }
    const newPlain = generateBirdPassword();
    const SALT_ROUNDS = 12;
    const newHash = await bcrypt.hash(newPlain, SALT_ROUNDS);
    await this.prisma.user.update({
      where: { id: compounder.id },
      data: { passwordHash: newHash },
    });
    return { username: compounder.username, newPassword: newPlain };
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
