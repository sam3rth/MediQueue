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

function TabLabel({ slot }: { slot: DaySlot }) {
  if (slot.isToday) {
    return (
      <span className="text-xs font-black">Today</span>
    );
  }

  const d = new Date(slot.dateStr + 'T00:00:00Z');
  const abbr = DAY_ABBR[d.getUTCDay()];
  const day = d.getUTCDate();

  return (
    <span className="flex flex-col items-center leading-tight">
      <span className="text-[10px] font-extrabold opacity-90">{abbr}</span>
      <span className="text-xs font-black">{day}</span>
    </span>
  );
}

export default function DateTabs({ selectedSessionId, selectedDate, onSelect }: DateTabsProps) {
  const [sessions, setSessions] = useState<QueueSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showOlderDays, setShowOlderDays] = useState(false);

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
      <div className="flex gap-1 items-center">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-9 w-10 bg-slate-200 dark:bg-slate-800/60 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  const slots = buildDaySlots(sessions, todayStr).reverse();

  return (
    <div className="flex items-center gap-1 max-w-full overflow-hidden">
      {/* Mobile << button (shows earlier 3 days) */}
      {!showOlderDays && (
        <button
          type="button"
          onClick={() => setShowOlderDays(true)}
          className="flex sm:hidden items-center justify-center min-w-[2rem] px-2 py-1.5 rounded-lg text-slate-900 dark:text-slate-400 dark:hover:text-white bg-slate-200 hover:bg-slate-300 dark:bg-slate-800/60 dark:hover:bg-slate-700 text-xs font-black transition-all shrink-0 border border-slate-300 dark:border-transparent"
          title="Show earlier days"
          aria-label="Show earlier days"
        >
          &laquo;
        </button>
      )}

      {/* Date tab buttons */}
      {slots.map((slot, index) => {
        const isSelected =
          slot.dateStr === selectedDate ||
          (!selectedDate && slot.isToday);

        const isOlderDay = index < 3; // day-6, day-5, day-4

        const visibilityClass = isOlderDay
          ? showOlderDays
            ? 'flex'
            : 'hidden sm:flex'
          : showOlderDays
            ? 'hidden sm:flex'
            : 'flex';

        return (
          <button
            key={slot.dateStr}
            onClick={() => onSelect(slot.sessionId, slot.dateStr, slot.isToday)}
            title={slot.dateStr}
            className={`items-center justify-center min-w-[2.5rem] sm:min-w-[2.75rem] px-2 sm:px-2.5 py-1.5 rounded-lg transition-all duration-150 shrink-0 ${visibilityClass} ${
              isSelected
                ? 'bg-cyan-100 text-cyan-950 border-2 border-cyan-600 dark:bg-cyan-500/20 dark:text-cyan-300 dark:border-cyan-500/40 shadow-xs dark:shadow-cyan-500/10'
                : slot.sessionId
                  ? 'text-slate-900 hover:text-black hover:bg-slate-200 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-700/60 border border-transparent'
                  : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:text-slate-600 dark:hover:text-slate-400 dark:hover:bg-slate-800/40 border border-transparent'
            }`}
          >
            <TabLabel slot={slot} />
          </button>
        );
      })}

      {/* Mobile >> button (returns to recent days + today) */}
      {showOlderDays && (
        <button
          type="button"
          onClick={() => setShowOlderDays(false)}
          className="flex sm:hidden items-center justify-center min-w-[2rem] px-2 py-1.5 rounded-lg text-slate-900 dark:text-slate-400 dark:hover:text-white bg-slate-200 hover:bg-slate-300 dark:bg-slate-800/60 dark:hover:bg-slate-700 text-xs font-black transition-all shrink-0 border border-slate-300 dark:border-transparent"
          title="Show recent days"
          aria-label="Show recent days"
        >
          &raquo;
        </button>
      )}
    </div>
  );
}
