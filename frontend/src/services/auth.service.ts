import api from './api';
import axios from 'axios';
import type { LoginResponse, RegisterResponse, CompoundInfo, DoctorInfo, ApiResponse } from '@/types';

export const authService = {
  async register(username: string, password: string): Promise<RegisterResponse> {
    const { data } = await api.post<ApiResponse<RegisterResponse>>('/auth/register', {
      username,
      password,
    });
    return data.data;
  },

  async login(username: string, password: string): Promise<LoginResponse> {
    const { data } = await api.post<ApiResponse<LoginResponse>>('/auth/login', {
      username,
      password,
    });
    return data.data;
  },

  async logout(): Promise<void> {
    await api.post('/auth/logout');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');
  },

  async refresh(): Promise<{ accessToken: string }> {
    const { data } = await axios.post(
      `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'}/auth/refresh`,
      {},
      { withCredentials: true },
    );
    return data.data;
  },

  // ── Legacy single-compounder (used by SetupWizard) ──

  async getCompounder(): Promise<CompoundInfo> {
    const { data } = await api.get<ApiResponse<CompoundInfo>>('/auth/compounder');
    return data.data;
  },

  async changeCompounderPassword(newPassword: string): Promise<{ username: string; newPassword: string }> {
    const { data } = await api.patch<ApiResponse<{ username: string; newPassword: string }>>(
      '/auth/change-compounder-password',
      { newPassword },
    );
    return data.data;
  },

  async generateCompounderPassword(): Promise<{ username: string; newPassword: string }> {
    const { data } = await api.post<ApiResponse<{ username: string; newPassword: string }>>(
      '/auth/generate-compounder-password',
    );
    return data.data;
  },

  // ── Doctor info ──

  async getDoctorInfo(): Promise<DoctorInfo> {
    const { data } = await api.get<ApiResponse<DoctorInfo>>('/auth/doctor/info');
    return data.data;
  },

  async changeDoctorDisplayName(displayName: string): Promise<{ displayName: string | null; message: string }> {
    const { data } = await api.patch<ApiResponse<{ displayName: string | null; message: string }>>(
      '/auth/doctor/display-name',
      { displayName },
    );
    return data.data;
  },

  // ── Multi-compounder management ──

  async getCompounders(): Promise<CompoundInfo[]> {
    const { data } = await api.get<ApiResponse<CompoundInfo[]>>('/auth/compounders');
    return data.data;
  },

  async addCompounder(password: string): Promise<CompoundInfo> {
    const { data } = await api.post<ApiResponse<CompoundInfo>>('/auth/compounders', { password });
    return data.data;
  },

  async deleteCompounder(id: string): Promise<{ message: string }> {
    const { data } = await api.delete<ApiResponse<{ message: string }>>(`/auth/compounders/${id}`);
    return data.data;
  },

  async changeCompounderPasswordById(
    id: string,
    newPassword: string,
  ): Promise<{ username: string; plainPassword: string; message: string }> {
    const { data } = await api.patch<ApiResponse<{ username: string; plainPassword: string; message: string }>>(
      `/auth/compounders/${id}/password`,
      { newPassword },
    );
    return data.data;
  },

  async changeCompounderUsernameById(
    id: string,
    newUsername: string,
  ): Promise<{ id: string; username: string; message: string }> {
    const { data } = await api.patch<ApiResponse<{ id: string; username: string; message: string }>>(
      `/auth/compounders/${id}/username`,
      { newUsername },
    );
    return data.data;
  },
};
