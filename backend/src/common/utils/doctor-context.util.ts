import { Role } from '@prisma/client';
import { UnauthorizedException } from '@nestjs/common';

export function getEffectiveDoctorId(user: any): string {
  if (!user) {
    throw new UnauthorizedException('User context missing');
  }
  if (user.role === Role.DOCTOR) {
    return user.id;
  }
  if (user.role === Role.COMPOUNDER && user.doctorId) {
    return user.doctorId;
  }
  throw new UnauthorizedException('Doctor context not found for user');
}
