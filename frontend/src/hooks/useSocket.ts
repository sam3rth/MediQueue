'use client';
import { useEffect } from 'react';
import { getSocket, connectSocket } from '@/lib/socket';
import { useAuth } from './useAuth';
import { Role } from '@/types';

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
  const { user } = useAuth();
  const stableEvents = events;

  useEffect(() => {
    if (!enabled) return;

    connectSocket();
    const socket = getSocket();

    const doctorId = user?.role === Role.DOCTOR ? user.id : user?.doctorId;

    const joinDoctorRoom = () => {
      if (doctorId) {
        socket.emit('joinRoom', { doctorId });
      }
    };

    if (socket.connected) {
      joinDoctorRoom();
    }

    socket.on('connect', joinDoctorRoom);

    const handlers = Object.entries(stableEvents) as [
      SocketEvent,
      (data?: any) => void,
    ][];

    handlers.forEach(([event, handler]) => {
      socket.on(event, handler);
    });

    return () => {
      socket.off('connect', joinDoctorRoom);
      handlers.forEach(([event, handler]) => {
        socket.off(event, handler);
      });
    };
  }, [enabled, user]);
}
