'use client';
import { useState } from 'react';
import { generateCredentialsTxt, downloadTxt } from '@/lib/utils';
import { authService } from '@/services/auth.service';

interface SetupWizardProps {
  isOpen: boolean;
  doctorUsername: string;
  compoundUsername: string;
  compoundPassword: string;
  accessToken: string;
  onComplete: () => void;
}

export default function SetupWizard({
  isOpen,
  doctorUsername,
  compoundUsername,
  compoundPassword,
  accessToken,
  onComplete,
}: SetupWizardProps) {
  const [step, setStep] = useState(1);
  const [passwordOption, setPasswordOption] = useState<'keep' | 'custom'>('keep');
  const [customPassword, setCustomPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [finalPassword, setFinalPassword] = useState(compoundPassword);

  if (!isOpen) return null;

  const handleNext = async () => {
    if (step === 1) {
      setStep(2);
    } else if (step === 2) {
      if (passwordOption === 'custom') {
        if (customPassword !== confirmPassword) {
          setError('Passwords do not match');
          return;
        }
        if (customPassword.length < 6) {
          setError('Password must be at least 6 characters');
          return;
        }
        setLoading(true);
        setError('');
        try {
          // Temporarily set token for request
          localStorage.setItem('accessToken', accessToken);
          await authService.changeCompounderPassword(customPassword);
          setFinalPassword(customPassword);
          setStep(3);
        } catch (err: any) {
          setError(err.message || 'Failed to change password');
        } finally {
          setLoading(false);
        }
      } else {
        setStep(3);
      }
    } else {
      const txt = generateCredentialsTxt({
        doctorUsername,
        compoundUsername,
        compoundPassword: finalPassword,
      });
      downloadTxt(txt, 'mediqueue_credentials.txt');
      onComplete();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl p-6 md:p-8 shadow-2xl">
        {step === 1 && (
          <div className="animate-fade-in text-center space-y-6">
            <div className="w-20 h-20 bg-green-500/20 text-green-400 rounded-full flex items-center justify-center mx-auto">
              <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-white">Accounts Created!</h2>
            <div className="bg-slate-800 p-4 rounded-xl text-left space-y-3">
              <p className="text-slate-300">Doctor Username: <span className="text-white font-semibold">{doctorUsername}</span></p>
              <p className="text-slate-300">Compounder Username: <span className="text-white font-semibold">{compoundUsername}</span></p>
              <p className="text-slate-300">Compounder Password: <span className="text-cyan-400 font-mono font-bold bg-slate-950 px-2 py-1 rounded">{compoundPassword}</span></p>
            </div>
            <button onClick={handleNext} className="w-full py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold rounded-lg transition-colors">
              Continue
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="animate-fade-in space-y-6">
            <h2 className="text-2xl font-bold text-white text-center">Compounder Password</h2>
            <div className="space-y-4">
              <label className={`flex items-center gap-3 p-4 border rounded-xl cursor-pointer transition-colors ${passwordOption === 'keep' ? 'border-cyan-500 bg-cyan-500/10' : 'border-slate-700 bg-slate-800'}`}>
                <input type="radio" name="pwdOption" checked={passwordOption === 'keep'} onChange={() => setPasswordOption('keep')} className="w-5 h-5 accent-cyan-500" />
                <span className="text-white">Keep generated password</span>
              </label>
              <label className={`flex items-center gap-3 p-4 border rounded-xl cursor-pointer transition-colors ${passwordOption === 'custom' ? 'border-cyan-500 bg-cyan-500/10' : 'border-slate-700 bg-slate-800'}`}>
                <input type="radio" name="pwdOption" checked={passwordOption === 'custom'} onChange={() => setPasswordOption('custom')} className="w-5 h-5 accent-cyan-500" />
                <span className="text-white">Set custom password</span>
              </label>
            </div>

            {passwordOption === 'custom' && (
              <div className="space-y-4 pt-2">
                <input
                  type="password"
                  placeholder="New password"
                  value={customPassword}
                  onChange={(e) => setCustomPassword(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-900 border border-slate-600 rounded-lg text-white"
                />
                <input
                  type="password"
                  placeholder="Confirm password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-900 border border-slate-600 rounded-lg text-white"
                />
              </div>
            )}
            {error && <p className="text-red-400 text-sm text-center">{error}</p>}
            <button onClick={handleNext} disabled={loading} className="w-full py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold rounded-lg transition-colors">
              {loading ? 'Saving...' : 'Next'}
            </button>
          </div>
        )}

        {step === 3 && (
          <div className="animate-fade-in text-center space-y-6">
            <h2 className="text-2xl font-bold text-white">All Set!</h2>
            <p className="text-slate-400">Clicking finish will automatically download the credentials file to your device. Keep it safe.</p>
            <button onClick={handleNext} className="w-full py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold rounded-lg shadow-lg">
              Download Credentials & Finish
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
