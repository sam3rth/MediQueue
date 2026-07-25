import api from './api';
import type { Patient, ApiResponse } from '@/types';

export interface CreatePatientData {
  name: string;
  phone?: string;
  age?: number;
  gender?: string;
}

export const patientService = {
  async getPatients(): Promise<Patient[]> {
    const { data } = await api.get<ApiResponse<Patient[]>>('/patients');
    return data.data;
  },

  async createPatient(patientData: CreatePatientData): Promise<Patient> {
    const { data } = await api.post<ApiResponse<Patient>>('/patients', patientData);
    return data.data;
  },

  async updatePatient(id: string, patientData: Partial<CreatePatientData>): Promise<Patient> {
    const { data } = await api.patch<ApiResponse<Patient>>(`/patients/${id}`, patientData);
    return data.data;
  },

  async deletePatient(id: string): Promise<void> {
    await api.delete(`/patients/${id}`);
  },
};
