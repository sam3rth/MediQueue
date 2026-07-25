import api from './api';
import type { QueueEntry, ApiResponse } from '@/types';

export const queueService = {
  async getQueue(): Promise<QueueEntry[]> {
    const { data } = await api.get<ApiResponse<QueueEntry[]>>('/queue');
    return data.data;
  },

  async addToQueue(patientId: string): Promise<QueueEntry> {
    const { data } = await api.post<ApiResponse<QueueEntry>>('/queue', { patientId });
    return data.data;
  },

  async callNext(): Promise<QueueEntry> {
    const { data } = await api.post<ApiResponse<QueueEntry>>('/queue/call-next');
    return data.data;
  },

  async updateQueueEntry(id: string, updates: { status?: string; queueNumber?: number }): Promise<QueueEntry> {
    const { data } = await api.patch<ApiResponse<QueueEntry>>(`/queue/${id}`, updates);
    return data.data;
  },

  async removeFromQueue(id: string): Promise<void> {
    await api.delete(`/queue/${id}`);
  },
};
