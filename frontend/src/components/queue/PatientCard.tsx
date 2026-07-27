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
      <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 flex flex-col items-center justify-center min-h-[200px] text-slate-400 backdrop-blur-sm">
        <svg className="w-12 h-12 mb-3 opacity-30 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
        <p className="font-semibold text-base tracking-wide text-slate-500">No patient {title.toLowerCase()}</p>
        <p className="text-xs text-slate-600 mt-1">The active queue is empty or has no waiting patients.</p>
      </div>
    );
  }

  const isCalled = patient.status === QueueStatus.CALLED;
  const displayName = getDisambiguatedName(patient, allEntries);

  return (
    <div className={`bg-slate-900/60 border ${isCalled ? 'border-cyan-500/50 shadow-[0_0_15px_rgba(6,182,212,0.15)] bg-cyan-950/5' : 'border-slate-800/80'} rounded-2xl p-6 relative overflow-hidden transition-all duration-300 backdrop-blur-sm`}>
      {isCalled && (
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-400 to-blue-500" />
      )}
      
      <div className="flex justify-between items-start mb-6">
        <h3 className="text-slate-400 font-bold text-sm tracking-wider uppercase">{title}</h3>
        {isCalled ? (
          <span className="flex items-center gap-1.5 text-xs font-semibold text-cyan-400 bg-cyan-400/10 px-2.5 py-1 rounded-full animate-pulse border border-cyan-400/20">
            <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full" />
            Now Serving
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-xs font-semibold text-yellow-400 bg-yellow-400/10 px-2.5 py-1 rounded-full border border-yellow-400/20">
            Next In Line
          </span>
        )}
      </div>

      <div className="flex items-center gap-6">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700/60 flex items-center justify-center shadow-inner flex-shrink-0">
          <span className="text-3xl font-extrabold bg-gradient-to-br from-white to-slate-400 bg-clip-text text-transparent">
            {patient.isEmergency ? '⚡' : patient.queueNumber}
          </span>
        </div>
        
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <h2 className="text-2xl font-bold text-white tracking-wide truncate">
              {displayName}
            </h2>
            {patient.isEmergency && (
              <span className="px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-[9px] font-bold text-amber-400 tracking-wider uppercase animate-pulse">
                ⚡ Emergency
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 text-sm text-slate-400">
            {patient.patient.age && <span className="font-semibold">{patient.patient.age} yrs</span>}
            {patient.patient.gender && (
              <>
                <span className="w-1 h-1 bg-slate-700 rounded-full" />
                <span className="capitalize font-medium">{patient.patient.gender.toLowerCase()}</span>
              </>
            )}
          </div>
          {patient.patient.phone && (
            <div className="mt-2 text-sm text-slate-300 flex items-center gap-1.5">
              <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
              <span className="font-mono text-slate-400">{patient.patient.phone}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
