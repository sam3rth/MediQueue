'use client';
import { useState } from 'react';
import type { QueueEntry } from '@/types';
import { QueueStatus } from '@/types';
import { formatTime } from '@/lib/utils';

interface QueueTableProps {
  queue: QueueEntry[];
  onUpdateStatus: (id: string, status: string) => void;
  onRemove: (id: string) => void;
  isUpdating: boolean;
  isRemoving: boolean;
}

export default function QueueTable({ queue, onUpdateStatus, onRemove, isUpdating, isRemoving }: QueueTableProps) {
  const [search, setSearch] = useState('');

  const filteredQueue = queue.filter((q) =>
    q.patient.name.toLowerCase().includes(search.toLowerCase())
  );

  const getStatusBadge = (status: QueueStatus) => {
    switch (status) {
      case QueueStatus.WAITING:
        return <span className="px-2 py-1 rounded bg-yellow-500/20 text-yellow-300 text-xs font-semibold">Waiting</span>;
      case QueueStatus.CALLED:
        return <span className="px-2 py-1 rounded bg-blue-500/20 text-blue-300 text-xs font-semibold animate-pulse">Called</span>;
      case QueueStatus.COMPLETED:
        return <span className="px-2 py-1 rounded bg-green-500/20 text-green-300 text-xs font-semibold">Completed</span>;
      case QueueStatus.ABSENT:
        return <span className="px-2 py-1 rounded bg-red-500/20 text-red-300 text-xs font-semibold">Absent</span>;
      default:
        return null;
    }
  };

  return (
    <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl overflow-hidden shadow-xl">
      <div className="p-4 border-b border-slate-700/50 flex flex-col sm:flex-row justify-between items-center gap-4">
        <h3 className="text-lg font-semibold text-white">Today's Queue</h3>
        <input
          type="text"
          placeholder="Search patient..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full sm:w-64 px-4 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:ring-2 focus:ring-cyan-500/50 outline-none"
        />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-300">
          <thead className="text-xs uppercase bg-slate-900/50 text-slate-400 border-b border-slate-700/50">
            <tr>
              <th className="px-4 py-3">#</th>
              <th className="px-4 py-3">Patient</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Time</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredQueue.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  No patients found.
                </td>
              </tr>
            ) : (
              filteredQueue.map((entry) => (
                <tr key={entry.id} className="border-b border-slate-700/50 hover:bg-slate-800/50 transition-colors">
                  <td className="px-4 py-3 font-semibold text-white">{entry.queueNumber}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-white">{entry.patient.name}</div>
                    <div className="text-xs text-slate-400">
                      {entry.patient.age ? `${entry.patient.age}y` : '-'} • {entry.patient.gender || '-'}
                    </div>
                  </td>
                  <td className="px-4 py-3">{getStatusBadge(entry.status)}</td>
                  <td className="px-4 py-3">{formatTime(entry.createdAt)}</td>
                  <td className="px-4 py-3 flex gap-2">
                    {entry.status === QueueStatus.WAITING && (
                      <button
                        onClick={() => onUpdateStatus(entry.id, QueueStatus.ABSENT)}
                        disabled={isUpdating}
                        className="px-2 py-1 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded text-xs transition-colors disabled:opacity-50"
                      >
                        Absent
                      </button>
                    )}
                    <button
                      onClick={() => {
                        if (confirm('Are you sure you want to remove this entry?')) {
                          onRemove(entry.id);
                        }
                      }}
                      disabled={isRemoving}
                      className="px-2 py-1 bg-slate-700 hover:bg-slate-600 rounded text-xs transition-colors disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
