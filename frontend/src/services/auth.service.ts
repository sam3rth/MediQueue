import api from './api';
import axios from 'axios';
import type { LoginResponse, RegisterResponse, CompoundInfo, ApiResponse } from '@/types';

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
};
