'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useQueue } from '@/hooks/useQueue';
import Navbar from '@/components/layout/Navbar';
import PatientCard from '@/components/queue/PatientCard';
import AddPatientForm from '@/components/queue/AddPatientForm';
import QueueTable from '@/components/queue/QueueTable';
import ResetQueueModal from '@/components/queue/ResetQueueModal';
import DateTabs from '@/components/queue/DateTabs';
import SearchModal from '@/components/queue/SearchModal';
import { Role, QueueStatus } from '@/types';

export default function DashboardPage() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();

  // ── Date-tab state ─────────────────────────────────────────────────────────
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const handleTabSelect = (sessionId: string | null, date: string, _isToday: boolean) => {
    setSelectedSessionId(sessionId);
    setSelectedDate(date);
  };

  // ── Queue (live or historical) ─────────────────────────────────────────────
  const {
    queue,
    currentPatient,
    nextPatient,
    waitingCount,
    completedCount,
    callNext,
    isCallingNext,
    updateQueue,
    isUpdating,
    removeFromQueue,
    isRemoving,
    reorderQueue,
    isToday,
  } = useQueue({ selectedSessionId, selectedDate });

  // ── Modal state ────────────────────────────────────────────────────────────
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [isAddPatientOpen, setIsAddPatientOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400">
        Loading...
      </div>
    );
  }

  const handleMarkCompleted = () => {
    if (currentPatient) {
      updateQueue({ id: currentPatient.id, updates: { status: QueueStatus.COMPLETED } });
    }
  };

  // ── Bordered queue container (tabs + search + table all in one box) ────────
  const QueueContainer = (
    <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl overflow-hidden shadow-xl backdrop-blur-md">
      {/* Top bar: date tabs (left) + search button (right) */}
      <div className="flex items-center justify-between gap-3 px-3 py-2 border-b border-slate-800/80">
        <DateTabs
          selectedSessionId={selectedSessionId}
          selectedDate={selectedDate}
          onSelect={handleTabSelect}
        />
        <button
          onClick={() => setIsSearchOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg text-xs font-medium transition-all shrink-0 border border-slate-700/40 hover:border-slate-600"
          title="Search patients"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          Search
        </button>
      </div>

      {/* Queue table — attached directly below the tabs bar */}
      <QueueTable
        queue={queue}
        onUpdateStatus={(id, status) => updateQueue({ id, updates: { status } })}
        onRemove={removeFromQueue}
        onReorder={(id, sortOrder) => reorderQueue({ entryId: id, newSortOrder: sortOrder })}
        userRole={user.role}
        isUpdating={isUpdating}
        isRemoving={isRemoving}
        readOnly={!isToday}
      />
    </div>
  );

  return (
    <>
      <Navbar />
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex flex-col min-h-[calc(100vh-4rem)] animate-fade-in">

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-4 flex flex-col items-center justify-center backdrop-blur-sm">
            <span className="text-slate-400 text-sm font-medium mb-1">Total Queue</span>
            <span className="text-2xl font-bold text-white">{queue.length}</span>
          </div>
          <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-4 flex flex-col items-center justify-center backdrop-blur-sm">
            <span className="text-yellow-400/80 text-sm font-medium mb-1">Waiting</span>
            <span className="text-2xl font-bold text-yellow-400">{waitingCount}</span>
          </div>
          <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-4 flex flex-col items-center justify-center backdrop-blur-sm">
            <span className="text-green-400/80 text-sm font-medium mb-1">Completed</span>
            <span className="text-2xl font-bold text-green-400">{completedCount}</span>
          </div>
        </div>

        {user.role === Role.DOCTOR ? (
          // ── DOCTOR VIEW ───────────────────────────────────────────────────
          <div className="space-y-8 flex-1">
            <div className="grid md:grid-cols-2 gap-6">
              <PatientCard patient={currentPatient} title="Currently Serving" allEntries={queue} />
              <PatientCard patient={nextPatient} title="Next Up" allEntries={queue} />
            </div>

            {/* Call Next + Mark Completed + Add Patient — today only */}
            {isToday ? (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="grid flex-1 gap-4 sm:grid-cols-2">
                  <button
                    onClick={() => callNext()}
                    disabled={isCallingNext || !nextPatient}
                    className="py-4 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-lg rounded-2xl shadow-lg shadow-cyan-500/20 disabled:opacity-50 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 disabled:shadow-none transition-all duration-200"
                  >
                    {isCallingNext ? 'Calling...' : 'Call Next Patient'}
                  </button>
                  <button
                    onClick={handleMarkCompleted}
                    disabled={isUpdating || !currentPatient}
                    className="py-4 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold text-lg rounded-2xl shadow-lg disabled:opacity-50 disabled:bg-slate-900/50 disabled:border-slate-800 disabled:text-slate-600 transition-all duration-200"
                  >
                    Mark Completed
                  </button>
                </div>
                <button
                  onClick={() => setIsAddPatientOpen(true)}
                  className="self-start whitespace-nowrap px-5 py-4 bg-slate-900/70 hover:bg-slate-800 border border-cyan-500/30 hover:border-cyan-400/60 text-cyan-300 hover:text-cyan-200 font-bold text-lg rounded-2xl transition-all duration-200 sm:self-auto"
                >
                  + Add Patient
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 px-4 py-3 bg-slate-800/40 border border-slate-700/50 rounded-xl text-slate-400 text-sm">
                <svg className="w-4 h-4 text-slate-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Viewing historical queue — read-only
              </div>
            )}

            {QueueContainer}
          </div>
        ) : (
          // ── COMPOUNDER VIEW ───────────────────────────────────────────────
          <div className="grid lg:grid-cols-3 gap-8 flex-1">
            <div className="lg:col-span-1">
              {isToday ? (
                <AddPatientForm />
              ) : (
                <div className="bg-slate-800/30 border border-slate-700/40 rounded-2xl p-6 text-center text-slate-500 text-sm space-y-2">
                  <svg className="w-8 h-8 text-slate-700 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p>Historical view</p>
                  <p className="text-xs text-slate-600">Switch to Today to add patients</p>
                </div>
              )}
            </div>
            <div className="lg:col-span-2">
              {QueueContainer}
            </div>
          </div>
        )}

        {/* Reset Queue — today only */}
        {isToday && (
          <div className="mt-12 pt-6 border-t border-slate-800 flex justify-end">
            <button
              onClick={() => setIsResetModalOpen(true)}
              className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 font-medium rounded-xl text-sm border border-red-500/20 transition-all duration-200 cursor-pointer"
            >
              Reset Active Queue
            </button>
          </div>
        )}

        {/* Modals */}
        <ResetQueueModal isOpen={isResetModalOpen} onClose={() => setIsResetModalOpen(false)} />
        <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />

        {user.role === Role.DOCTOR && isAddPatientOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-4 py-8 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-patient-dialog-title"
          >
            <div className="relative w-full max-w-md">
              <button
                type="button"
                onClick={() => setIsAddPatientOpen(false)}
                className="absolute right-3 top-3 z-10 rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
                aria-label="Close add patient form"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18 18 6M6 6l12 12" />
                </svg>
              </button>
              <div id="add-patient-dialog-title" className="sr-only">Add patient</div>
              <AddPatientForm onSuccess={() => setIsAddPatientOpen(false)} />
            </div>
          </div>
        )}
      </main>
    </>
  );
}
