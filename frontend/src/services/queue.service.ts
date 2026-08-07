import api from './api';
import type { QueueEntry, QueueSession, PatientSearchResult, ApiResponse } from '@/types';

export const queueService = {
  // ── Today's live queue ──────────────────────────────────────────────────────

  async getQueue(): Promise<QueueEntry[]> {
    const { data } = await api.get<ApiResponse<QueueEntry[]>>('/queue');
    return data.data;
  },

  // ── Sessions (date tabs) ────────────────────────────────────────────────────

  async getSessions(): Promise<QueueSession[]> {
    const { data } = await api.get<ApiResponse<QueueSession[]>>('/queue/sessions');
    return data.data;
  },

  async getQueueForSession(sessionId: string): Promise<QueueEntry[]> {
    const { data } = await api.get<ApiResponse<QueueEntry[]>>(`/queue/session/${sessionId}`);
    return data.data;
  },

  // ── Patient search ──────────────────────────────────────────────────────────

  async searchPatients(query: string): Promise<PatientSearchResult[]> {
    const { data } = await api.get<ApiResponse<PatientSearchResult[]>>('/queue/search', {
      params: { q: query },
    });
    return data.data;
  },

  // ── Mutations (today only) ──────────────────────────────────────────────────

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

  async updateQueueEntry(id: string, updates: { status?: string }): Promise<QueueEntry> {
    const { data } = await api.patch<ApiResponse<QueueEntry>>(`/queue/${id}`, updates);
    return data.data;
  },

  async removeFromQueue(id: string): Promise<void> {
    await api.delete(`/queue/${id}`);
  },

  async requestReset(): Promise<{ resetId: string; code: string }> {
    const { data } = await api.post<ApiResponse<{ resetId: string; code: string }>>('/queue/request-reset');
    return data.data;
  },

  async confirmReset(resetId: string, code: string): Promise<{ message: string; sessionId: string }> {
    const { data } = await api.post<ApiResponse<{ message: string; sessionId: string }>>('/queue/confirm-reset', { resetId, code });
    return data.data;
  },
};
