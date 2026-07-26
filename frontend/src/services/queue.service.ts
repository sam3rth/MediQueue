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

  async addEmergencyToQueue(patientId: string): Promise<QueueEntry> {
    const { data } = await api.post<ApiResponse<QueueEntry>>('/queue/emergency', { patientId });
    return data.data;
  },

  async callNext(): Promise<QueueEntry> {
    const { data } = await api.post<ApiResponse<QueueEntry>>('/queue/call-next');
    return data.data;
  },

  async reorderQueue(entryId: string, newSortOrder: number): Promise<QueueEntry> {
    const { data } = await api.patch<ApiResponse<QueueEntry>>('/queue/reorder', { entryId, newSortOrder });
    return data.data;
  },

  async updateQueueEntry(id: string, updates: { status?: string; queueNumber?: number }): Promise<QueueEntry> {
    const { data } = await api.patch<ApiResponse<QueueEntry>>(`/queue/${id}`, updates);
    return data.data;
  },

  async removeFromQueue(id: string): Promise<void> {
    await api.delete(`/queue/${id}`);
  },

  async requestReset(): Promise<{ resetId: string; code: string }> {
    const { data } = await api.post<ApiResponse<{ resetId: string; code: string }>>('/queue/reset-request');
    return data.data;
  },

  async confirmReset(resetId: string, code: string): Promise<{ message: string; sessionId: string }> {
    const { data } = await api.post<ApiResponse<{ message: string; sessionId: string }>>('/queue/reset-confirm', { resetId, code });
    return data.data;
  },
};
