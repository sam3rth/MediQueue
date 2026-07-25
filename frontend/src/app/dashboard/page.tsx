'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useQueue } from '@/hooks/useQueue';
import Navbar from '@/components/layout/Navbar';
import PatientCard from '@/components/queue/PatientCard';
import AddPatientForm from '@/components/queue/AddPatientForm';
import QueueTable from '@/components/queue/QueueTable';
import { Role, QueueStatus } from '@/types';

export default function DashboardPage() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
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
  } = useQueue();

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  if (authLoading || !user) return <div className="min-h-screen bg-slate-950 flex items-center justify-center">Loading...</div>;

  const handleMarkCompleted = () => {
    if (currentPatient) {
      updateQueue({ id: currentPatient.id, updates: { status: QueueStatus.COMPLETED } });
    }
  };

  return (
    <>
      <Navbar />
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 flex flex-col items-center justify-center">
            <span className="text-slate-400 text-sm font-medium mb-1">Total Queue</span>
            <span className="text-2xl font-bold text-white">{queue.length}</span>
          </div>
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 flex flex-col items-center justify-center">
            <span className="text-yellow-400/80 text-sm font-medium mb-1">Waiting</span>
            <span className="text-2xl font-bold text-yellow-400">{waitingCount}</span>
          </div>
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 flex flex-col items-center justify-center">
            <span className="text-green-400/80 text-sm font-medium mb-1">Completed</span>
            <span className="text-2xl font-bold text-green-400">{completedCount}</span>
          </div>
        </div>

        {user.role === Role.DOCTOR ? (
          // DOCTOR VIEW
          <div className="space-y-8">
            <div className="grid md:grid-cols-2 gap-6">
              <PatientCard patient={currentPatient} title="Currently Serving" />
              <PatientCard patient={nextPatient} title="Next Up" />
            </div>
            <div className="flex gap-4">
              <button
                onClick={() => callNext()}
                disabled={isCallingNext || !nextPatient}
                className="flex-1 py-4 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-lg rounded-2xl shadow-lg shadow-cyan-500/20 disabled:opacity-50 transition-all"
              >
                {isCallingNext ? 'Calling...' : 'Call Next Patient'}
              </button>
              <button
                onClick={handleMarkCompleted}
                disabled={isUpdating || !currentPatient}
                className="flex-1 py-4 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold text-lg rounded-2xl shadow-lg disabled:opacity-50 transition-all"
              >
                Mark Completed
              </button>
            </div>
            <div>
              <h3 className="text-xl font-bold text-white mb-4">Today's Queue List</h3>
              <QueueTable
                queue={queue}
                onUpdateStatus={(id, status) => updateQueue({ id, updates: { status } })}
                onRemove={removeFromQueue}
                isUpdating={isUpdating}
                isRemoving={isRemoving}
              />
            </div>
          </div>
        ) : (
          // COMPOUNDER VIEW
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1">
              <AddPatientForm />
            </div>
            <div className="lg:col-span-2">
              <QueueTable
                queue={queue}
                onUpdateStatus={(id, status) => updateQueue({ id, updates: { status } })}
                onRemove={removeFromQueue}
                isUpdating={isUpdating}
                isRemoving={isRemoving}
              />
            </div>
          </div>
        )}
      </main>
    </>
  );
}
