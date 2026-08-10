export enum Role {
  DOCTOR = 'DOCTOR',
  COMPOUNDER = 'COMPOUNDER',
}

export enum Gender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  OTHER = 'OTHER',
}

export enum QueueStatus {
  WAITING = 'WAITING',
  CALLED = 'CALLED',
  COMPLETED = 'COMPLETED',
  ABSENT = 'ABSENT',
}

export interface User {
  id: string;
  username: string;
  role: Role;
  doctorId?: string | null;
  displayName?: string | null;
  createdAt?: string;
}

export interface Patient {
  id: string;
  name: string;
  phone?: string | null;
  age?: number | null;
  gender?: Gender | null;
  createdAt: string;
}

export interface QueueEntry {
  id: string;
  queueNumber: number | null;
  sortOrder: number;
  isEmergency: boolean;
  isReAdmitted?: boolean;
  patientId: string;
  patient: Patient;
  status: QueueStatus;
  sessionId: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokens {
  accessToken: string;
}

export interface LoginResponse {
  user: User;
  accessToken: string;
}

export interface RegisterResponse {
  doctor: User;
  compounder: User;
  compoundPassword: string;
  accessToken: string;
}

export interface CompoundInfo {
  id: string;
  username: string;
  role: Role;
  createdAt: string;
  plainPassword?: string | null;
}

export interface DoctorInfo {
  id: string;
  username: string;
  displayName: string | null;
  role: Role;
}

export interface QueueSession {
  id: string;
  date: string; // YYYY-MM-DD
  isActive: boolean;
  createdAt: string;
}

export interface PatientSearchResult {
  id: string;
  name: string;
  phone: string | null;
  age: number | null;
  gender: Gender | null;
  lastVisit: string | null; // YYYY-MM-DD
}

export interface ApiResponse<T> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
}
