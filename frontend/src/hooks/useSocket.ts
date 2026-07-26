'use client';
import { useEffect, useCallback } from 'react';
import { getSocket, connectSocket } from '@/lib/socket';

type SocketEvent =
  | 'queue:updated'
  | 'queue:called'
  | 'queue:completed'
  | 'queue:reset'
  | 'queue:reordered';

export function useSocket(
  events: Partial<Record<SocketEvent, (data?: any) => void>>,
  enabled = true,
) {
  const stableEvents = events;

  useEffect(() => {
    if (!enabled) return;

    connectSocket();
    const socket = getSocket();

    const handlers = Object.entries(stableEvents) as [
      SocketEvent,
      (data?: any) => void,
    ][];

    handlers.forEach(([event, handler]) => {
      socket.on(event, handler);
    });

    return () => {
      handlers.forEach(([event, handler]) => {
        socket.off(event, handler);
      });
    };
  }, [enabled]);
}
