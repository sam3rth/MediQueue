'use client';
import { useState, useEffect, useRef } from 'react';
import type { QueueEntry } from '@/types';
import { QueueStatus, Role } from '@/types';
import { formatTime } from '@/lib/utils';
import { getDisambiguatedName } from '@/lib/disambiguate';

interface QueueTableProps {
  queue: QueueEntry[];
  onUpdateStatus: (id: string, status: string) => void;
  onRemove: (id: string) => void;
  onReorder: (id: string, newSortOrder: number) => void;
  userRole: Role;
  isUpdating: boolean;
  isRemoving: boolean;
  readOnly?: boolean;
  isToday?: boolean;
}

export default function QueueTable({
  queue,
  onUpdateStatus,
  onRemove,
  onReorder,
  userRole,
  isUpdating,
  isRemoving,
  readOnly = false,
  isToday = true,
}: QueueTableProps) {
  const isCompounder = userRole === Role.COMPOUNDER;
  const [highlightedEntryId, setHighlightedEntryId] = useState<string | null>(null);
  const prevEntriesRef = useRef<Map<string, { status: QueueStatus; isReAdmitted?: boolean }>>(new Map());
  const isInitialMount = useRef(true);

  // Auto-scroll and blink twice for newly added or re-admitted patients
  useEffect(() => {
    const currentMap = new Map(
      queue.map((q) => [q.id, { status: q.status, isReAdmitted: q.isReAdmitted }])
    );

    if (isInitialMount.current) {
      isInitialMount.current = false;
      prevEntriesRef.current = currentMap;
      return;
    }

    // Detect either:
    // 1. Brand new patient added
    // 2. Patient who was ABSENT and is now RE-ADMITTED back to WAITING
    const targetEntry = queue.find((q) => {
      const prev = prevEntriesRef.current.get(q.id);
      if (!prev) return true; // Brand new patient
      if (prev.status === QueueStatus.ABSENT && q.status === QueueStatus.WAITING) return true; // Re-admitted
      return false;
    });

    prevEntriesRef.current = currentMap;

    if (targetEntry) {
      setHighlightedEntryId(targetEntry.id);

      // Smoothly scroll the row into view
      setTimeout(() => {
        const rowEl = document.getElementById(`queue-row-${targetEntry.id}`);
        if (rowEl) {
          rowEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100);

      // Clear the highlight after blinking twice
      const timer = setTimeout(() => {
        setHighlightedEntryId(null);
      }, 2000);

      return () => clearTimeout(timer);
    }
  }, [queue]);

  // Pre-compute the indices of WAITING patients for boundary checks
  const waitingIndices = queue
    .map((q, i) => (q.status === QueueStatus.WAITING ? i : -1))
    .filter((i) => i !== -1);

  const canReorder = (entry: QueueEntry) =>
    isCompounder &&
    !readOnly &&
    entry.status === QueueStatus.WAITING &&
    (entry.isEmergency || !!entry.isReAdmitted);

  const handleMoveUp = (entryIndex: number) => {
    const entry = queue[entryIndex];
    // Find the previous WAITING patient in the list
    const currentWaitingPos = waitingIndices.indexOf(entryIndex);
    if (currentWaitingPos <= 0) return; // Already at top of waiting list

    const targetIndex = waitingIndices[currentWaitingPos - 1];
    const targetEntry = queue[targetIndex];

    // Place just before the target: midpoint between target and whatever is above it
    let newSortOrder: number;
    if (currentWaitingPos - 1 === 0 && targetIndex === 0) {
      // Target is the very first entry
      newSortOrder = targetEntry.sortOrder / 2;
    } else {
      const aboveTargetIndex = currentWaitingPos - 2 >= 0
        ? waitingIndices[currentWaitingPos - 2]
        : targetIndex - 1;
      const aboveEntry = queue[aboveTargetIndex];
      if (aboveEntry && aboveEntry.sortOrder < targetEntry.sortOrder) {
        newSortOrder = (aboveEntry.sortOrder + targetEntry.sortOrder) / 2;
      } else {
        newSortOrder = targetEntry.sortOrder / 2;
      }
    }

    onReorder(entry.id, newSortOrder);
  };

  const handleMoveDown = (entryIndex: number) => {
    const entry = queue[entryIndex];
    // Find the next WAITING patient in the list
    const currentWaitingPos = waitingIndices.indexOf(entryIndex);
    if (currentWaitingPos === -1 || currentWaitingPos >= waitingIndices.length - 1) return;

    const targetIndex = waitingIndices[currentWaitingPos + 1];
    const targetEntry = queue[targetIndex];

    // Place just after the target: midpoint between target and whatever is below it
    let newSortOrder: number;
    if (currentWaitingPos + 2 < waitingIndices.length) {
      const belowTargetIndex = waitingIndices[currentWaitingPos + 2];
      const belowEntry = queue[belowTargetIndex];
      newSortOrder = (targetEntry.sortOrder + belowEntry.sortOrder) / 2;
    } else {
      newSortOrder = targetEntry.sortOrder + 1000;
    }

    onReorder(entry.id, newSortOrder);
  };

  const getStatusBadge = (status: QueueStatus) => {
    switch (status) {
      case QueueStatus.WAITING:
        return <span className="px-2.5 py-1 rounded-md bg-amber-100 dark:bg-yellow-500/10 border border-amber-300 dark:border-yellow-500/20 text-amber-950 dark:text-yellow-400 text-xs font-black">Waiting</span>;
      case QueueStatus.CALLED:
        return <span className="px-2.5 py-1 rounded-md bg-cyan-100 dark:bg-cyan-500/10 border-2 border-cyan-400 dark:border-cyan-500/20 text-cyan-950 dark:text-cyan-400 text-xs font-black animate-pulse shadow-xs dark:shadow-[0_0_8px_rgba(6,182,212,0.1)]">Called</span>;
      case QueueStatus.COMPLETED:
        return <span className="px-2.5 py-1 rounded-md bg-emerald-100 dark:bg-green-500/10 border border-emerald-300 dark:border-green-500/20 text-emerald-950 dark:text-green-400 text-xs font-black">Completed</span>;
      case QueueStatus.ABSENT:
        return <span className="px-2.5 py-1 rounded-md bg-rose-100 dark:bg-red-500/10 border border-rose-300 dark:border-red-500/20 text-rose-950 dark:text-red-400 text-xs font-black">Absent</span>;
      default:
        return null;
    }
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm text-slate-800 dark:text-slate-300">
        <thead className="text-xs uppercase bg-slate-100/90 dark:bg-slate-950/40 text-slate-900 dark:text-slate-400 border-b-2 border-slate-300 dark:border-slate-800/80 font-black">
          <tr>
            {isCompounder && !readOnly && <th className="px-4 py-3 w-16">Order</th>}
            <th className="px-4 py-3 w-20">Queue No.</th>
            <th className="px-4 py-3">Patient</th>
            <th className="px-4 py-3 w-24">Status</th>
            <th className="px-4 py-3 w-24">Check In</th>
            {!readOnly && <th className="px-4 py-3 w-36">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {queue.length === 0 ? (
            <tr>
              <td
                colSpan={
                  4 +
                  (isCompounder && !readOnly ? 1 : 0) +
                  (!readOnly ? 1 : 0)
                }
                className="px-4 py-12 text-center text-slate-600 dark:text-slate-500"
              >
                <svg className="w-12 h-12 text-slate-400 dark:text-slate-600 mx-auto mb-3 opacity-60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <span className="text-sm font-bold tracking-wide text-slate-800 dark:text-slate-400">No patients in the list.</span>
              </td>
            </tr>
          ) : (
            queue.map((entry, idx) => {
              const displayName = getDisambiguatedName(entry, queue);
              const reorderable = canReorder(entry);
              const waitingPos = waitingIndices.indexOf(idx);
              const isFirstWaiting = waitingPos === 0;
              const isLastWaiting = waitingPos === waitingIndices.length - 1;
              const isNewPatient = entry.id === highlightedEntryId;
              const isCompletedOrAbsent =
                entry.status === QueueStatus.COMPLETED || entry.status === QueueStatus.ABSENT;
              const shouldFadeOut = isCompletedOrAbsent;

              return (
                <tr
                  key={entry.id}
                  id={`queue-row-${entry.id}`}
                  className={`border-b border-slate-200 dark:border-slate-800/80 transition-all duration-200 ${
                    shouldFadeOut
                      ? 'opacity-40 hover:opacity-75 bg-slate-50/60 dark:bg-slate-900/40'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'
                  } ${
                    isNewPatient
                      ? 'animate-blink-twice'
                      : ''
                  } ${
                    entry.status === QueueStatus.CALLED
                      ? 'bg-cyan-50 dark:bg-cyan-500/15 border-l-4 border-l-cyan-600 dark:border-l-cyan-400 shadow-xs dark:shadow-[inset_0_0_24px_rgba(6,182,212,0.12)]'
                      : entry.isEmergency
                      ? 'border-l-4 border-l-amber-500 bg-amber-50/60 dark:bg-amber-950/5'
                      : entry.isReAdmitted
                      ? 'border-l-4 border-l-cyan-500 bg-cyan-50/40 dark:bg-cyan-950/5'
                      : ''
                  }`}
                >
                  {/* Reorder Column */}
                  {isCompounder && !readOnly && (
                    <td className="px-3 py-3.5 align-middle">
                      {reorderable ? (
                        <div className="flex flex-col items-center gap-0.5">
                          <button
                            onClick={() => handleMoveUp(idx)}
                            disabled={isFirstWaiting || isUpdating}
                            className="p-1 rounded-md text-cyan-700 hover:text-cyan-900 hover:bg-cyan-100 dark:text-cyan-400 dark:hover:text-cyan-300 dark:hover:bg-slate-800 transition-all disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer"
                            title="Move up"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 15l7-7 7 7" />
                            </svg>
                          </button>
                          <button
                            onClick={() => handleMoveDown(idx)}
                            disabled={isLastWaiting || isUpdating}
                            className="p-1 rounded-md text-cyan-700 hover:text-cyan-900 hover:bg-cyan-100 dark:text-cyan-400 dark:hover:text-cyan-300 dark:hover:bg-slate-800 transition-all disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer"
                            title="Move down"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>
                        </div>
                      ) : (
                        <span className="p-1 text-slate-300 dark:text-slate-700 block w-7 text-center font-bold select-none">—</span>
                      )}
                    </td>
                  )}

                  {/* Queue Number */}
                  <td className="px-4 py-3.5 font-bold text-slate-950 dark:text-white align-middle">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-700 flex items-center justify-center text-sm font-black shadow-xs dark:shadow-inner">
                      {entry.isEmergency || entry.isReAdmitted ? '—' : entry.queueNumber ?? '—'}
                    </div>
                  </td>

                  {/* Patient Info */}
                  <td className="px-4 py-3.5 align-middle">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-extrabold text-slate-950 dark:text-white text-base tracking-tight">{displayName}</span>
                      {entry.isEmergency && (
                        <span className="flex items-center gap-0.5 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-950 border border-amber-300 dark:bg-amber-500/10 dark:border-amber-500/30 text-[10px] font-black dark:text-amber-400 tracking-wider uppercase animate-pulse">
                          ⚡ Emergency
                        </span>
                      )}
                      {entry.isReAdmitted && (
                        <span className="flex items-center gap-0.5 px-2.5 py-0.5 rounded-full bg-cyan-100 text-cyan-950 border border-cyan-300 dark:bg-cyan-500/10 dark:border-cyan-500/30 text-[10px] font-black dark:text-cyan-400 tracking-wider uppercase">
                          🔄 Re-admitted
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-700 dark:text-slate-400 font-bold mt-0.5">
                      {entry.patient.age ? `${entry.patient.age}y` : '-'} • {entry.patient.gender || '-'}
                    </div>
                  </td>

                  {/* Status */}
                  <td className="px-4 py-3.5 align-middle">{getStatusBadge(entry.status)}</td>

                  {/* Check In Time */}
                  <td className="px-4 py-3.5 text-slate-800 dark:text-slate-400 align-middle font-mono text-xs font-bold">{formatTime(entry.createdAt)}</td>

                  {/* Actions */}
                  <td className="px-4 py-3.5 align-middle">
                    {!readOnly && (
                      <div className="flex gap-2 items-center">
                        {/* WAITING status: can mark Absent */}
                        {entry.status === QueueStatus.WAITING && (
                          <button
                            onClick={() => onUpdateStatus(entry.id, QueueStatus.ABSENT)}
                            disabled={isUpdating}
                            className="px-2.5 py-1 bg-rose-100 hover:bg-rose-200 text-rose-950 hover:text-black border border-rose-300 dark:bg-red-500/10 dark:hover:bg-red-500/20 dark:text-red-400 dark:border-red-500/20 rounded-lg text-xs font-extrabold transition-all disabled:opacity-50 shadow-xs cursor-pointer"
                            title="Mark patient absent"
                          >
                            Absent
                          </button>
                        )}

                        {/* Delete: compounder only, not for CALLED or COMPLETED */}
                        {isCompounder &&
                          entry.status !== QueueStatus.CALLED &&
                          entry.status !== QueueStatus.COMPLETED && (
                            <button
                              onClick={() => {
                                if (confirm('Are you sure you want to remove this patient from the queue?')) {
                                  onRemove(entry.id);
                                }
                              }}
                              disabled={isRemoving}
                              className="px-2.5 py-1 bg-slate-100 hover:bg-rose-100 text-slate-800 hover:text-rose-950 border border-slate-300 hover:border-rose-300 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-400 dark:hover:text-red-400 dark:border-slate-700/80 rounded-lg text-xs font-extrabold transition-all disabled:opacity-50 shadow-xs cursor-pointer"
                              title="Remove from queue"
                            >
                              Delete
                            </button>
                          )}

                        {/* ABSENT status: Re-admit icon button (circular arrows) */}
                        {entry.status === QueueStatus.ABSENT && (
                          <button
                            onClick={() => onUpdateStatus(entry.id, QueueStatus.WAITING)}
                            disabled={isUpdating}
                            className="p-1.5 bg-cyan-100 hover:bg-cyan-200 text-cyan-800 hover:text-cyan-950 border border-cyan-300 dark:bg-cyan-500/20 dark:hover:bg-cyan-500/30 dark:text-cyan-300 dark:border-cyan-500/30 rounded-lg transition-all disabled:opacity-50 shadow-xs cursor-pointer"
                            title="Re-admit patient back to queue"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M4 4v5h5M20 20v-5h-5" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M20.49 9A9 9 0 0 0 5.64 5.64L4 4m16 16l-1.64-1.64A9 9 0 0 1 3.51 15" />
                            </svg>
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
