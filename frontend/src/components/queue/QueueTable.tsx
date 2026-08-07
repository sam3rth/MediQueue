'use client';
import { useState } from 'react';
import type { QueueEntry } from '@/types';
import { QueueStatus, Role } from '@/types';
import { formatTime } from '@/lib/utils';
import { getDisambiguatedName } from '@/lib/disambiguate';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface QueueTableProps {
  queue: QueueEntry[];
  onUpdateStatus: (id: string, status: string) => void;
  onRemove: (id: string) => void;
  onReorder: (id: string, newSortOrder: number) => void;
  userRole: Role;
  isUpdating: boolean;
  isRemoving: boolean;
  readOnly?: boolean;
}

interface SortableRowProps {
  entry: QueueEntry;
  allEntries: QueueEntry[];
  userRole: Role;
  onUpdateStatus: (id: string, status: string) => void;
  onRemove: (id: string) => void;
  isUpdating: boolean;
  isRemoving: boolean;
  readOnly: boolean;
}

function SortableRow({
  entry,
  allEntries,
  userRole,
  onUpdateStatus,
  onRemove,
  isUpdating,
  isRemoving,
  readOnly,
}: SortableRowProps) {
  const isCompounder = userRole === Role.COMPOUNDER;
  const isDraggable = isCompounder && !readOnly && entry.status !== QueueStatus.COMPLETED && entry.status !== QueueStatus.ABSENT;

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: entry.id,
    disabled: !isDraggable,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 1,
    position: 'relative' as const,
  };

  const getStatusBadge = (status: QueueStatus) => {
    switch (status) {
      case QueueStatus.WAITING:
        return <span className="px-2.5 py-1 rounded bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-xs font-semibold">Waiting</span>;
      case QueueStatus.CALLED:
        return <span className="px-2.5 py-1 rounded bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-semibold animate-pulse shadow-[0_0_8px_rgba(6,182,212,0.1)]">Called</span>;
      case QueueStatus.COMPLETED:
        return <span className="px-2.5 py-1 rounded bg-green-500/10 border border-green-500/20 text-green-400 text-xs font-semibold">Completed</span>;
      case QueueStatus.ABSENT:
        return <span className="px-2.5 py-1 rounded bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold">Absent</span>;
      default:
        return null;
    }
  };

  const displayName = getDisambiguatedName(entry, allEntries);

  return (
    <tr
      ref={setNodeRef}
      style={style}
      className={`border-b border-slate-800/80 hover:bg-slate-800/30 transition-colors ${
        isDragging ? 'bg-slate-800/70 shadow-2xl border-cyan-500/30 scale-[1.01]' : ''
      } ${entry.status === QueueStatus.CALLED ? 'bg-cyan-500/15 border-l-4 border-l-cyan-400 shadow-[inset_0_0_24px_rgba(6,182,212,0.12)]' : entry.isEmergency ? 'border-l-2 border-l-amber-500/60 bg-amber-950/5' : ''
      }`}
    >
      {isCompounder && !readOnly && (
        <td className="px-4 py-3.5 align-middle">
          {isDraggable ? (
            <button
              {...attributes}
              {...listeners}
              className="p-1 text-slate-500 hover:text-cyan-400 cursor-grab active:cursor-grabbing hover:bg-slate-800 rounded transition-all touch-none"
              title="Drag to reorder"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 8h16M4 16h16" />
              </svg>
            </button>
          ) : (
            <span className="p-1 text-slate-700 block w-7 text-center">-</span>
          )}
        </td>
      )}
      <td className="px-4 py-3.5 font-bold text-white align-middle">
        <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-sm shadow-inner">
          {entry.isEmergency ? '—' : entry.queueNumber}
        </div>
      </td>
      <td className="px-4 py-3.5 align-middle">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-white tracking-wide">{displayName}</span>
          {entry.isEmergency && (
            <span className="flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-[10px] font-bold text-amber-400 tracking-wider uppercase animate-pulse">
              ⚡ Emergency
            </span>
          )}
        </div>
        <div className="text-xs text-slate-400 mt-0.5">
          {entry.patient.age ? `${entry.patient.age}y` : '-'} • {entry.patient.gender || '-'}
        </div>
      </td>
      <td className="px-4 py-3.5 align-middle">{getStatusBadge(entry.status)}</td>
      <td className="px-4 py-3.5 text-slate-400 align-middle font-mono text-xs">{formatTime(entry.createdAt)}</td>
      <td className="px-4 py-3.5 align-middle">
        {!readOnly && (
          <div className="flex gap-2">
            {entry.status === QueueStatus.WAITING && (
              <button
                onClick={() => onUpdateStatus(entry.id, QueueStatus.ABSENT)}
                disabled={isUpdating}
                className="px-2.5 py-1 bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20 rounded-lg text-xs font-semibold transition-all disabled:opacity-50"
              >
                Absent
              </button>
            )}
            {isCompounder && (
              <button
                onClick={() => {
                  if (confirm('Are you sure you want to remove this patient from the queue?')) {
                    onRemove(entry.id);
                  }
                }}
                disabled={isRemoving}
                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-red-400 border border-slate-700/80 rounded-lg text-xs font-semibold transition-all disabled:opacity-50"
              >
                Delete
              </button>
            )}
          </div>
        )}
      </td>
    </tr>
  );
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
}: QueueTableProps) {
  const [search, setSearch] = useState('');
  // search state kept but input removed — filtering still works if needed internally
  void search;

  const filteredQueue = queue.filter((q) =>
    q.patient.name.toLowerCase().includes(search.toLowerCase())
  );

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = filteredQueue.findIndex((q) => q.id === active.id);
    const newIndex = filteredQueue.findIndex((q) => q.id === over.id);

    if (oldIndex !== -1 && newIndex !== -1) {
      const listCopy = [...filteredQueue];
      const [removed] = listCopy.splice(oldIndex, 1);
      listCopy.splice(newIndex, 0, removed);

      let newSortOrder: number;
      if (newIndex === 0) {
        newSortOrder = listCopy[1] ? listCopy[1].sortOrder / 2 : 1000;
      } else if (newIndex === listCopy.length - 1) {
        newSortOrder = listCopy[listCopy.length - 2] ? listCopy[listCopy.length - 2].sortOrder + 1000 : 1000;
      } else {
        const prevOrder = listCopy[newIndex - 1].sortOrder;
        const nextOrder = listCopy[newIndex + 1].sortOrder;
        newSortOrder = (prevOrder + nextOrder) / 2;
      }

      onReorder(active.id as string, newSortOrder);
    }
  };

  const isCompounder = userRole === Role.COMPOUNDER;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-300">
            <thead className="text-xs uppercase bg-slate-950/40 text-slate-400 border-b border-slate-800/80">
              <tr>
                {isCompounder && !readOnly && <th className="px-4 py-3 w-12">Drag</th>}
                <th className="px-4 py-3 w-20">Queue No.</th>
                <th className="px-4 py-3">Patient</th>
                <th className="px-4 py-3 w-24">Status</th>
                <th className="px-4 py-3 w-24">Check In</th>
                {!readOnly && <th className="px-4 py-3 w-32">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filteredQueue.length === 0 ? (
                <tr>
                  <td
                    colSpan={
                      4 +
                      (isCompounder && !readOnly ? 1 : 0) +
                      (!readOnly ? 1 : 0)
                    }
                    className="px-4 py-12 text-center text-slate-500"
                  >
                    <svg className="w-12 h-12 text-slate-600 mx-auto mb-3 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                    <span className="text-sm font-medium tracking-wide">No patients in the list.</span>
                  </td>
                </tr>
              ) : (
                <SortableContext
                  items={filteredQueue.map((q) => q.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {filteredQueue.map((entry) => (
                    <SortableRow
                      key={entry.id}
                      entry={entry}
                      allEntries={queue}
                      userRole={userRole}
                      onUpdateStatus={onUpdateStatus}
                      onRemove={onRemove}
                      isUpdating={isUpdating}
                      isRemoving={isRemoving}
                      readOnly={readOnly}
                    />
                  ))}
                </SortableContext>
              )}
            </tbody>
          </table>
        </div>
    </DndContext>
  );
}
