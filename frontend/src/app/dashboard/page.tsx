'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useQueue } from '@/hooks/useQueue';
import Navbar from '@/components/layout/Navbar';
import PatientCard from '@/components/queue/PatientCard';
import AddPatientForm from '@/components/queue/AddPatientForm';
import QueueTable from '@/components/queue/QueueTable';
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

  // ── Modal state ────────────────────────────────────────────────────
  const [isAddPatientOpen, setIsAddPatientOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-slate-600 dark:text-slate-400 font-bold">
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
    <div className="bg-white dark:bg-slate-900/40 border border-slate-300 dark:border-slate-800/80 rounded-2xl overflow-hidden shadow-sm dark:shadow-xl backdrop-blur-md transition-colors duration-200">
      {/* Top bar: date tabs (left) + search button (right) */}
      <div className="flex items-center justify-between gap-2 px-2.5 sm:px-3 py-2.5 border-b border-slate-300 dark:border-slate-800/80 bg-slate-100/70 dark:bg-transparent">
        <DateTabs
          selectedSessionId={selectedSessionId}
          selectedDate={selectedDate}
          onSelect={handleTabSelect}
        />
        <button
          onClick={() => setIsSearchOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 text-slate-900 hover:text-black bg-white hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:bg-transparent dark:hover:bg-slate-800 rounded-lg text-xs font-bold transition-all shrink-0 border border-slate-300 dark:border-slate-700/40 hover:border-slate-400 dark:hover:border-slate-600 shadow-xs"
          title="Search patients"
        >
          <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <span className="shrink-0">Search</span>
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
        isToday={isToday}
      />
    </div>
  );

  return (
    <>
      <Navbar />
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex flex-col min-h-[calc(100vh-4rem)] animate-fade-in transition-colors duration-200">

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="bg-white dark:bg-slate-900/40 border border-slate-300 dark:border-slate-800/80 rounded-2xl p-4 flex flex-col items-center justify-center backdrop-blur-sm shadow-sm transition-colors duration-200">
            <span className="text-slate-600 dark:text-slate-400 text-xs uppercase tracking-wider font-bold mb-1">Total Queue</span>
            <span className="text-3xl font-black text-slate-950 dark:text-white">{queue.length}</span>
          </div>
          <div className="bg-amber-50/50 dark:bg-slate-900/40 border border-amber-300 dark:border-slate-800/80 rounded-2xl p-4 flex flex-col items-center justify-center backdrop-blur-sm shadow-sm transition-colors duration-200">
            <span className="text-amber-900 dark:text-yellow-400/80 text-xs uppercase tracking-wider font-bold mb-1">Waiting</span>
            <span className="text-3xl font-black text-amber-900 dark:text-yellow-400">{waitingCount}</span>
          </div>
          <div className="bg-emerald-50/50 dark:bg-slate-900/40 border border-emerald-300 dark:border-slate-800/80 rounded-2xl p-4 flex flex-col items-center justify-center backdrop-blur-sm shadow-sm transition-colors duration-200">
            <span className="text-emerald-900 dark:text-green-400/80 text-xs uppercase tracking-wider font-bold mb-1">Completed</span>
            <span className="text-3xl font-black text-emerald-900 dark:text-green-400">{completedCount}</span>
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
                    disabled={isCallingNext || !nextPatient || !!currentPatient}
                    title={
                      currentPatient
                        ? 'Please complete consultation for the current patient before calling the next patient'
                        : !nextPatient
                        ? 'No waiting patients in queue'
                        : 'Call next patient'
                    }
                    className="py-4 bg-gradient-to-r from-cyan-600 to-blue-700 hover:from-cyan-500 hover:to-blue-600 text-white font-extrabold text-lg rounded-2xl shadow-md shadow-cyan-600/20 disabled:opacity-50 disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-400 disabled:shadow-none dark:disabled:from-slate-800 dark:disabled:to-slate-800 dark:disabled:text-slate-500 transition-all duration-200 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {isCallingNext ? 'Calling...' : 'Call Next Patient'}
                  </button>
                  <button
                    onClick={handleMarkCompleted}
                    disabled={isUpdating || !currentPatient}
                    className="py-4 bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border-2 border-slate-300 dark:border-slate-700 text-slate-950 dark:text-white font-extrabold text-lg rounded-2xl shadow-sm disabled:opacity-50 disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 dark:disabled:bg-slate-900/50 dark:disabled:border-slate-800 dark:disabled:text-slate-600 transition-all duration-200 cursor-pointer disabled:cursor-not-allowed"
                  >
                    Mark Completed
                  </button>
                </div>
                <button
                  onClick={() => setIsAddPatientOpen(true)}
                  className="self-start whitespace-nowrap px-6 py-4 bg-cyan-50 hover:bg-cyan-100/90 dark:bg-slate-900/70 dark:hover:bg-slate-800 border-2 border-cyan-600 dark:border-cyan-500/30 hover:border-cyan-700 dark:hover:border-cyan-400/60 text-cyan-900 dark:text-cyan-300 hover:text-black dark:hover:text-cyan-200 font-extrabold text-lg rounded-2xl transition-all duration-200 shadow-sm sm:self-auto"
                >
                  + Add Patient
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 px-4 py-3 bg-slate-100 dark:bg-slate-800/40 border border-slate-300 dark:border-slate-700/50 rounded-xl text-slate-800 dark:text-slate-400 text-sm font-bold">
                <svg className="w-4 h-4 text-slate-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
                <div className="bg-white dark:bg-slate-800/30 border border-slate-300 dark:border-slate-700/40 rounded-2xl p-6 text-center text-slate-700 dark:text-slate-400 text-sm space-y-2 shadow-sm">
                  <svg className="w-8 h-8 text-slate-500 dark:text-slate-600 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="font-extrabold text-slate-950 dark:text-slate-300">Historical view</p>
                  <p className="text-xs text-slate-600 dark:text-slate-500 font-medium">Switch to Today to add patients</p>
                </div>
              )}
            </div>
            <div className="lg:col-span-2">
              {QueueContainer}
            </div>
          </div>
        )}

        {/* Modals */}
        <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />

        {user.role === Role.DOCTOR && isAddPatientOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 dark:bg-slate-950/80 px-4 py-8 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-patient-dialog-title"
          >
            <div className="relative w-full max-w-md">
              <button
                type="button"
                onClick={() => setIsAddPatientOpen(false)}
                className="absolute right-3 top-3 z-10 rounded-lg p-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-950 dark:hover:text-white transition-colors"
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
