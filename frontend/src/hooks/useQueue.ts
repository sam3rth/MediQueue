'use client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queueService } from '@/services/queue.service';
import { useSocket } from './useSocket';
import type { QueueEntry } from '@/types';
import { QueueStatus } from '@/types';

interface UseQueueOptions {
  /** The session ID to view. Pass null (or omit) to view today's live queue. */
  selectedSessionId?: string | null;
  /** The date string of the selected session (YYYY-MM-DD), used to derive isToday. */
  selectedDate?: string | null;
}

export function useQueue(options: UseQueueOptions = {}) {
  const { selectedSessionId = null, selectedDate = null } = options;
  const queryClient = useQueryClient();

  const todayStr = new Date().toISOString().slice(0, 10);
  // isToday is true when no date is selected yet (initial load) or the selected date IS today
  const isToday = !selectedDate || selectedDate === todayStr;

  // Live queue (today) — driven by WebSocket events
  const liveQueueQuery = useQuery<QueueEntry[]>({
    queryKey: ['queue'],
    queryFn: queueService.getQueue,
    staleTime: 30_000,
    enabled: isToday,
  });

  // Historical queue — static fetch, no socket invalidation
  const historicalQueueQuery = useQuery<QueueEntry[]>({
    queryKey: ['queue', 'session', selectedSessionId],
    queryFn: () => queueService.getQueueForSession(selectedSessionId!),
    staleTime: 60_000,
    enabled: !isToday && !!selectedSessionId,
  });

  // Socket events only invalidate today's queue
  useSocket({
    'queue:updated': () => {
      if (isToday) queryClient.invalidateQueries({ queryKey: ['queue'] });
    },
    'queue:called': () => {
      if (isToday) queryClient.invalidateQueries({ queryKey: ['queue'] });
    },
    'queue:completed': () => {
      if (isToday) queryClient.invalidateQueries({ queryKey: ['queue'] });
    },
    'queue:reset': () => {
      if (isToday) queryClient.invalidateQueries({ queryKey: ['queue'] });
    },
    'queue:reordered': () => {
      if (isToday) queryClient.invalidateQueries({ queryKey: ['queue'] });
    },
  });

  const activeQuery = isToday ? liveQueueQuery : historicalQueueQuery;
  const queue: QueueEntry[] = activeQuery.data ?? [];

  // ── Mutations (only meaningful when today is selected) ─────────────────────

  const callNextMutation = useMutation({
    mutationFn: queueService.callNext,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['queue'] }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: { status?: string } }) =>
      queueService.updateQueueEntry(id, updates),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['queue'] }),
  });

  const removeMutation = useMutation({
    mutationFn: queueService.removeFromQueue,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['queue'] }),
  });

  const reorderMutation = useMutation({
    mutationFn: ({ entryId, newSortOrder }: { entryId: string; newSortOrder: number }) =>
      queueService.reorderQueue(entryId, newSortOrder),
    onMutate: async ({ entryId, newSortOrder }) => {
      await queryClient.cancelQueries({ queryKey: ['queue'] });
      const previousQueue = queryClient.getQueryData<QueueEntry[]>(['queue']);
      if (previousQueue) {
        const updated = previousQueue.map((item) =>
          item.id === entryId ? { ...item, sortOrder: newSortOrder } : item
        );
        updated.sort((a, b) => a.sortOrder - b.sortOrder);
        queryClient.setQueryData(['queue'], updated);
      }
      return { previousQueue };
    },
    onError: (_err, _variables, context) => {
      if (context?.previousQueue) {
        queryClient.setQueryData(['queue'], context.previousQueue);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['queue'] });
    },
  });

  const addEmergencyMutation = useMutation({
    mutationFn: queueService.addEmergencyToQueue,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['queue'] }),
  });

  // ── Derived values ─────────────────────────────────────────────────────────

  const currentPatient = queue.find((e) => e.status === QueueStatus.CALLED) || null;
  const nextPatient = queue.find((e) => e.status === QueueStatus.WAITING) || null;
  const waitingCount = queue.filter((e) => e.status === QueueStatus.WAITING).length;
  const completedCount = queue.filter((e) => e.status === QueueStatus.COMPLETED).length;

  return {
    queue,
    isLoading: activeQuery.isLoading,
    error: activeQuery.error,
    refetch: activeQuery.refetch,
    isToday,
    currentPatient,
    nextPatient,
    waitingCount,
    completedCount,
    callNext: callNextMutation.mutate,
    isCallingNext: callNextMutation.isPending,
    updateQueue: updateMutation.mutate,
    isUpdating: updateMutation.isPending,
    removeFromQueue: removeMutation.mutate,
    isRemoving: removeMutation.isPending,
    reorderQueue: reorderMutation.mutate,
    isReordering: reorderMutation.isPending,
    addEmergencyToQueue: addEmergencyMutation.mutate,
    isAddingEmergency: addEmergencyMutation.isPending,
  };
}

export type UseQueueReturn = ReturnType<typeof useQueue>;
