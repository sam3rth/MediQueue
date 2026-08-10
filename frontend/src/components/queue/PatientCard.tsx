import type { QueueEntry } from '@/types';
import { QueueStatus } from '@/types';
import { getDisambiguatedName } from '@/lib/disambiguate';

interface PatientCardProps {
  patient: QueueEntry | null;
  title: string;
  allEntries?: QueueEntry[];
}

export default function PatientCard({ patient, title, allEntries = [] }: PatientCardProps) {
  if (!patient) {
    return (
      <div className="bg-white dark:bg-slate-900/40 border border-slate-300 dark:border-slate-800/80 rounded-2xl p-6 flex flex-col items-center justify-center min-h-[200px] text-slate-600 dark:text-slate-400 shadow-sm backdrop-blur-sm transition-colors duration-200">
        <svg className="w-12 h-12 mb-3 opacity-50 text-slate-400 dark:text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
        <p className="font-extrabold text-base tracking-wide text-slate-900 dark:text-slate-400">No patient {title.toLowerCase()}</p>
        <p className="text-xs text-slate-600 dark:text-slate-500 mt-1 font-medium">The active queue is empty or has no waiting patients.</p>
      </div>
    );
  }

  const isCalled = patient.status === QueueStatus.CALLED;
  const displayName = getDisambiguatedName(patient, allEntries);

  return (
    <div className={`bg-white dark:bg-slate-900/60 border ${
      isCalled
        ? 'border-2 border-cyan-600 dark:border-cyan-500/50 shadow-md shadow-cyan-100 dark:shadow-[0_0_15px_rgba(6,182,212,0.15)] bg-gradient-to-br from-cyan-50/80 to-white dark:bg-cyan-950/5'
        : 'border border-slate-300 dark:border-slate-800/80 shadow-sm'
    } rounded-2xl p-6 relative overflow-hidden transition-all duration-300 backdrop-blur-sm`}>
      {isCalled && (
        <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-cyan-600 to-blue-600" />
      )}
      
      <div className="flex justify-between items-start mb-6">
        <h3 className="text-slate-700 dark:text-slate-400 font-extrabold text-xs tracking-wider uppercase">{title}</h3>
        {isCalled ? (
          <span className="flex items-center gap-1.5 text-xs font-extrabold text-cyan-900 dark:text-cyan-400 bg-cyan-100 dark:bg-cyan-400/10 px-3 py-1 rounded-full animate-pulse border border-cyan-300 dark:border-cyan-400/20 shadow-xs">
            <span className="w-2 h-2 bg-cyan-600 dark:bg-cyan-400 rounded-full" />
            Now Serving
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-xs font-extrabold text-amber-900 dark:text-yellow-400 bg-amber-100 dark:bg-yellow-400/10 px-3 py-1 rounded-full border border-amber-300 dark:border-yellow-400/20 shadow-xs">
            Next In Line
          </span>
        )}
      </div>

      <div className="flex items-center gap-6">
        <div className="w-20 h-20 rounded-2xl bg-slate-100 dark:bg-gradient-to-br dark:from-slate-800 dark:to-slate-900 border-2 border-slate-300 dark:border-slate-700/60 flex items-center justify-center shadow-inner flex-shrink-0">
          <span className="text-3xl font-black text-slate-950 dark:bg-gradient-to-br dark:from-white dark:to-slate-400 dark:bg-clip-text dark:text-transparent">
            {patient.isEmergency ? '⚡' : patient.isReAdmitted ? '🔄' : patient.queueNumber ?? '—'}
          </span>
        </div>
        
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <h2 className="text-2xl font-black text-slate-950 dark:text-white tracking-tight truncate">
              {displayName}
            </h2>
            {patient.isEmergency && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-950 border border-amber-300 dark:bg-amber-500/10 dark:border-amber-500/30 text-[10px] font-black dark:text-amber-400 tracking-wider uppercase animate-pulse">
                ⚡ Emergency
              </span>
            )}
            {patient.isReAdmitted && (
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-100 text-cyan-950 border border-cyan-300 dark:bg-cyan-500/10 dark:border-cyan-500/30 text-[10px] font-black dark:text-cyan-400 tracking-wider uppercase">
                🔄 Re-admitted
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-400 font-bold">
            {patient.patient.age && <span>{patient.patient.age} yrs</span>}
            {patient.patient.gender && (
              <>
                <span className="w-1.5 h-1.5 bg-slate-400 dark:bg-slate-700 rounded-full" />
                <span className="capitalize">{patient.patient.gender.toLowerCase()}</span>
              </>
            )}
          </div>
          {patient.patient.phone && (
            <div className="mt-2 text-sm text-slate-950 dark:text-slate-300 flex items-center gap-1.5">
              <svg className="w-4 h-4 text-slate-600 dark:text-slate-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
              <span className="font-mono text-slate-950 dark:text-slate-400 font-bold">{patient.patient.phone}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
