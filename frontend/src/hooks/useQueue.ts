'use client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queueService } from '@/services/queue.service';
import { useSocket } from './useSocket';
import type { QueueEntry } from '@/types';
import { QueueStatus } from '@/types';

export function useQueue() {
  const queryClient = useQueryClient();

  const {
    data: queue = [],
    isLoading,
    error,
    refetch,
  } = useQuery<QueueEntry[]>({
    queryKey: ['queue'],
    queryFn: queueService.getQueue,
    staleTime: 30_000,
  });

  useSocket({
    'queue:updated': () => queryClient.invalidateQueries({ queryKey: ['queue'] }),
    'queue:called': () => queryClient.invalidateQueries({ queryKey: ['queue'] }),
    'queue:completed': () => queryClient.invalidateQueries({ queryKey: ['queue'] }),
    'queue:reset': () => queryClient.invalidateQueries({ queryKey: ['queue'] }),
    'queue:reordered': () => queryClient.invalidateQueries({ queryKey: ['queue'] }),
  });

  const callNextMutation = useMutation({
    mutationFn: queueService.callNext,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['queue'] }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: { status?: string; queueNumber?: number } }) =>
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
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['queue'] }),
  });

  const addEmergencyMutation = useMutation({
    mutationFn: queueService.addEmergencyToQueue,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['queue'] }),
  });

  const currentPatient = queue.find((e) => e.status === QueueStatus.CALLED) || null;
  const nextPatient = queue.find((e) => e.status === QueueStatus.WAITING) || null;
  const waitingCount = queue.filter((e) => e.status === QueueStatus.WAITING).length;
  const completedCount = queue.filter((e) => e.status === QueueStatus.COMPLETED).length;

  return {
    queue,
    isLoading,
    error,
    refetch,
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
