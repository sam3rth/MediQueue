import type { QueueEntry } from '@/types';
import { QueueStatus } from '@/types';

interface PatientCardProps {
  patient: QueueEntry | null;
  title: string;
}

export default function PatientCard({ patient, title }: PatientCardProps) {
  if (!patient) {
    return (
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-6 flex flex-col items-center justify-center min-h-[200px] text-slate-400">
        <svg className="w-12 h-12 mb-3 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M20 12H4M12 20V4" />
        </svg>
        <p className="font-medium text-lg">No patient {title.toLowerCase()}</p>
      </div>
    );
  }

  const isCalled = patient.status === QueueStatus.CALLED;

  return (
    <div className={`bg-slate-800 border ${isCalled ? 'border-cyan-500/50 shadow-[0_0_15px_rgba(6,182,212,0.15)]' : 'border-slate-700'} rounded-2xl p-6 relative overflow-hidden transition-all`}>
      {isCalled && (
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-400 to-blue-500" />
      )}
      
      <div className="flex justify-between items-start mb-6">
        <h3 className="text-slate-400 font-medium">{title}</h3>
        {isCalled && (
          <span className="flex items-center gap-1.5 text-xs font-semibold text-cyan-400 bg-cyan-400/10 px-2.5 py-1 rounded-full animate-pulse">
            <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full" />
            Now Serving
          </span>
        )}
      </div>

      <div className="flex items-center gap-6">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-slate-700 to-slate-800 border border-slate-600 flex items-center justify-center shadow-inner flex-shrink-0">
          <span className="text-3xl font-bold bg-gradient-to-br from-white to-slate-400 bg-clip-text text-transparent">
            {patient.queueNumber}
          </span>
        </div>
        
        <div>
          <h2 className="text-2xl font-bold text-white mb-1 truncate max-w-[200px] sm:max-w-[300px]">
            {patient.patient.name}
          </h2>
          <div className="flex items-center gap-3 text-sm text-slate-400">
            {patient.patient.age && <span>{patient.patient.age} yrs</span>}
            {patient.patient.gender && (
              <>
                <span className="w-1 h-1 bg-slate-600 rounded-full" />
                <span className="capitalize">{patient.patient.gender.toLowerCase()}</span>
              </>
            )}
          </div>
          {patient.patient.phone && (
            <div className="mt-2 text-sm text-slate-300 flex items-center gap-1.5">
              <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
              {patient.patient.phone}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
