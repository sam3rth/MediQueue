'use client';
import { useState } from 'react';
import { queueService } from '@/services/queue.service';
import { useQueryClient } from '@tanstack/react-query';

interface ResetQueueModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ResetQueueModal({ isOpen, onClose }: ResetQueueModalProps) {
  const queryClient = useQueryClient();
  const [step, setStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);
  const [resetData, setResetData] = useState<{ resetId: string; code: string } | null>(null);
  const [userInput, setUserInput] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleStartReset = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await queueService.requestReset();
      setResetData(data);
      setStep(2);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to request reset code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetData) return;

    if (userInput.trim() !== resetData.code) {
      setError('Confirmation code does not match. Please try again.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await queueService.confirmReset(resetData.resetId, userInput.trim());
      queryClient.invalidateQueries({ queryKey: ['queue'] });
      handleClose();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to reset queue. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setStep(1);
    setResetData(null);
    setUserInput('');
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-700/50 rounded-2xl p-6 md:p-8 shadow-2xl animate-fade-in relative overflow-hidden">
        {loading && (
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center z-10">
            <div className="w-8 h-8 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}

        <button 
          onClick={handleClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
          disabled={loading}
        >
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {step === 1 && (
          <div className="space-y-6 text-center">
            <div className="w-16 h-16 bg-red-500/10 text-red-400 rounded-full flex items-center justify-center mx-auto border border-red-500/20">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-bold text-white">Reset Daily Queue</h3>
              <p className="text-sm text-slate-400">
                This will end the current active session. Existing patient entries will be saved in history, and a fresh list starting at queue number 1 will begin.
              </p>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 text-red-400 text-sm">
                {error}
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={handleClose}
                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-xl transition-colors border border-slate-700"
                disabled={loading}
              >
                Cancel
              </button>
              <button
                onClick={handleStartReset}
                className="flex-1 py-2.5 bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500 text-white font-semibold rounded-xl transition-all shadow-lg shadow-red-500/10"
                disabled={loading}
              >
                Reset Queue
              </button>
            </div>
          </div>
        )}

        {step === 2 && resetData && (
          <form onSubmit={handleConfirmReset} className="space-y-6 text-center">
            <div className="space-y-2">
              <h3 className="text-xl font-bold text-white">Confirm Reset</h3>
              <p className="text-sm text-slate-400">
                Please enter the 3-digit confirmation code below to reset the queue.
              </p>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-2xl py-5 px-6 max-w-[200px] mx-auto flex items-center justify-center">
              <span className="text-4xl font-extrabold tracking-wider bg-gradient-to-r from-red-400 to-orange-400 bg-clip-text text-transparent select-none">
                {resetData.code}
              </span>
            </div>

            <div className="space-y-2 text-left">
              <label htmlFor="confirmCode" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Enter Code
              </label>
              <input
                id="confirmCode"
                type="text"
                maxLength={3}
                placeholder="---"
                value={userInput}
                onChange={(e) => setUserInput(e.target.value.replace(/\D/g, ''))}
                autoFocus
                className="w-full px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl text-white text-center text-xl font-bold placeholder-slate-600 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500/50 transition-colors"
                disabled={loading}
              />
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 text-red-400 text-sm text-left">
                {error}
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleClose}
                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-xl transition-colors border border-slate-700"
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500 text-white font-semibold rounded-xl transition-all shadow-lg shadow-red-500/10 disabled:opacity-50"
                disabled={loading || userInput.length !== 3}
              >
                Confirm
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
