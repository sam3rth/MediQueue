'use client';
import { useEffect, useState } from 'react';
import { queueService } from '@/services/queue.service';
import type { QueueSession } from '@/types';

// Two-char day abbreviations (Sun=0, Mon=1, ...)
const DAY_ABBR = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

interface DaySlot {
  dateStr: string;      // YYYY-MM-DD
  sessionId: string | null;
  isToday: boolean;
}

interface DateTabsProps {
  selectedSessionId: string | null;
  selectedDate: string | null;
  onSelect: (sessionId: string | null, date: string, isToday: boolean) => void;
}

function buildDaySlots(sessions: QueueSession[], todayStr: string): DaySlot[] {
  const sessionMap = new Map(sessions.map((s) => [s.date, s.id]));

  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(todayStr + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    return {
      dateStr,
      sessionId: sessionMap.get(dateStr) ?? null,
      isToday: i === 0,
    };
  });
}

function TabLabel({ slot, todayStr }: { slot: DaySlot; todayStr: string }) {
  if (slot.isToday) {
    return (
      <span className="text-xs font-semibold">Today</span>
    );
  }

  const d = new Date(slot.dateStr + 'T00:00:00Z');
  const abbr = DAY_ABBR[d.getUTCDay()];
  const day = d.getUTCDate();
  void todayStr;

  return (
    <span className="flex flex-col items-center leading-tight">
      <span className="text-[10px] font-semibold opacity-70">{abbr}</span>
      <span className="text-xs font-bold">{day}</span>
    </span>
  );
}

export default function DateTabs({ selectedSessionId, selectedDate, onSelect }: DateTabsProps) {
  const [sessions, setSessions] = useState<QueueSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const todayStr = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    queueService
      .getSessions()
      .then((data) => {
        setSessions(data);
        // Auto-select today on first mount if nothing selected yet
        if (!selectedDate) {
          const todaySession = data.find((s) => s.date === todayStr);
          onSelect(todaySession?.id ?? null, todayStr, true);
        }
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (isLoading) {
    return (
      <div className="flex gap-1">
        {[...Array(7)].map((_, i) => (
          <div key={i} className="h-9 w-10 bg-slate-800/60 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  const slots = buildDaySlots(sessions, todayStr).reverse();

  return (
    <div className="flex items-center gap-0.5">
      {slots.map((slot) => {
        const isSelected =
          slot.dateStr === selectedDate ||
          (!selectedDate && slot.isToday);

        return (
          <button
            key={slot.dateStr}
            onClick={() => onSelect(slot.sessionId, slot.dateStr, slot.isToday)}
            title={slot.dateStr}
            className={`flex items-center justify-center min-w-[2.75rem] px-2.5 py-1.5 rounded-lg transition-all duration-150 ${
              isSelected
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm shadow-cyan-500/10'
                : slot.sessionId
                  ? 'text-slate-300 hover:text-white hover:bg-slate-700/60 border border-transparent'
                  : 'text-slate-600 hover:text-slate-400 hover:bg-slate-800/40 border border-transparent'
            }`}
          >
            <TabLabel slot={slot} todayStr={todayStr} />
          </button>
        );
      })}
    </div>
  );
}
