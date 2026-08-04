'use client';
import { useState } from 'react';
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
  const [showPassword, setShowPassword] = useState(false);
  const [showFinalPassword, setShowFinalPassword] = useState(false);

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
      onComplete();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden">

        {/* Progress bar */}
        <div className="h-1 bg-slate-800">
          <div
            className="h-full bg-gradient-to-r from-cyan-500 to-blue-600 transition-all duration-500"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        <div className="p-6 md:p-8">

          {/* ── Step 1: Credentials Display ── */}
          {step === 1 && (
            <div className="animate-fade-in space-y-6">
              <div className="text-center space-y-3">
                <div className="w-16 h-16 bg-green-500/20 text-green-400 rounded-full flex items-center justify-center mx-auto">
                  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-white">Doctor Account Created!</h2>
                <p className="text-slate-400 text-sm">Your default compounder account has been set up. You can manage credentials anytime from <span className="text-slate-300">Settings</span>.</p>
              </div>

              {/* Credentials card */}
              <div className="bg-slate-800/80 border border-slate-700 rounded-xl overflow-hidden">
                <div className="px-4 py-3 bg-slate-800 border-b border-slate-700">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Compounder Credentials</p>
                </div>
                <div className="p-4 space-y-4">
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Doctor Account</p>
                    <p className="text-slate-200 font-mono text-sm bg-slate-900 px-3 py-2 rounded-lg">{doctorUsername}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Default Compounder Username</p>
                    <p className="text-cyan-300 font-mono text-sm bg-slate-900 px-3 py-2 rounded-lg font-semibold">{compoundUsername}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Default Compounder Password</p>
                    <div className="flex items-center gap-2 bg-slate-900 px-3 py-2 rounded-lg">
                      <p className="text-cyan-300 font-mono text-sm font-bold flex-1 tracking-wider">
                        {showPassword ? compoundPassword : '••••••••'}
                      </p>
                      <button
                        onClick={() => setShowPassword(!showPassword)}
                        className="text-slate-400 hover:text-white transition-colors p-1"
                        title={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? (
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 4.411m0 0L21 21" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <button
                onClick={handleNext}
                className="w-full py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold rounded-lg transition-colors"
              >
                Continue
              </button>
            </div>
          )}

          {/* ── Step 2: Password Option ── */}
          {step === 2 && (
            <div className="animate-fade-in space-y-6">
              <div className="text-center space-y-2">
                <h2 className="text-2xl font-bold text-white">Compounder Password</h2>
                <p className="text-slate-400 text-sm">Keep the generated password or set a custom one.</p>
              </div>

              <div className="space-y-3">
                <label
                  className={`flex items-center gap-3 p-4 border rounded-xl cursor-pointer transition-colors ${
                    passwordOption === 'keep'
                      ? 'border-cyan-500 bg-cyan-500/10'
                      : 'border-slate-700 bg-slate-800/50 hover:border-slate-600'
                  }`}
                >
                  <input
                    type="radio"
                    name="pwdOption"
                    checked={passwordOption === 'keep'}
                    onChange={() => {
                      setPasswordOption('keep');
                      setError('');
                    }}
                    className="w-4 h-4 accent-cyan-500"
                  />
                  <div>
                    <p className="text-white font-medium">Keep generated password</p>
                    <p className="text-slate-400 text-xs mt-0.5">Use the password shown in the previous step</p>
                  </div>
                </label>

                <label
                  className={`flex items-center gap-3 p-4 border rounded-xl cursor-pointer transition-colors ${
                    passwordOption === 'custom'
                      ? 'border-cyan-500 bg-cyan-500/10'
                      : 'border-slate-700 bg-slate-800/50 hover:border-slate-600'
                  }`}
                >
                  <input
                    type="radio"
                    name="pwdOption"
                    checked={passwordOption === 'custom'}
                    onChange={() => {
                      setPasswordOption('custom');
                      setError('');
                    }}
                    className="w-4 h-4 accent-cyan-500"
                  />
                  <div>
                    <p className="text-white font-medium">Set custom password</p>
                    <p className="text-slate-400 text-xs mt-0.5">Choose your own password for the compounder</p>
                  </div>
                </label>
              </div>

              {passwordOption === 'custom' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm text-slate-400 mb-1.5">New Password</label>
                    <input
                      type="password"
                      placeholder="Minimum 6 characters"
                      value={customPassword}
                      onChange={(e) => {
                        setCustomPassword(e.target.value);
                        setError('');
                      }}
                      className="w-full px-4 py-2.5 bg-slate-900 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-slate-400 mb-1.5">Confirm Password</label>
                    <input
                      type="password"
                      placeholder="Repeat the password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        setError('');
                      }}
                      className="w-full px-4 py-2.5 bg-slate-900 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all"
                    />
                  </div>
                </div>
              )}

              {error && (
                <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 rounded-lg p-3">
                  <svg className="w-4 h-4 text-red-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  <p className="text-red-400 text-sm">{error}</p>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => setStep(1)}
                  className="px-4 py-2.5 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
                >
                  Back
                </button>
                <button
                  onClick={handleNext}
                  disabled={loading}
                  className="flex-1 py-2.5 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-semibold rounded-lg transition-colors"
                >
                  {loading ? 'Saving...' : 'Next'}
                </button>
              </div>
            </div>
          )}

          {/* ── Step 3: All Set ── */}
          {step === 3 && (
            <div className="animate-fade-in space-y-6">
              <div className="text-center space-y-3">
                <div className="w-16 h-16 bg-gradient-to-br from-cyan-500/20 to-blue-600/20 text-cyan-400 rounded-full flex items-center justify-center mx-auto">
                  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-white">You're All Set!</h2>
                <p className="text-slate-400 text-sm">Your clinic workspace is ready. Here's a final summary of your compounder credentials.</p>
              </div>

              {/* Final credentials summary */}
              <div className="bg-slate-800/80 border border-slate-700 rounded-xl overflow-hidden">
                <div className="px-4 py-3 bg-slate-800 border-b border-slate-700">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Final Credentials</p>
                </div>
                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-slate-500">Username</p>
                    <p className="text-cyan-300 font-mono text-sm font-semibold">{compoundUsername}</p>
                  </div>
                  <div className="border-t border-slate-700/50" />
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-slate-500">Password</p>
                    <div className="flex items-center gap-2">
                      <p className="text-cyan-300 font-mono text-sm font-bold">
                        {showFinalPassword ? finalPassword : '••••••••'}
                      </p>
                      <button
                        onClick={() => setShowFinalPassword(!showFinalPassword)}
                        className="text-slate-400 hover:text-white transition-colors"
                        title={showFinalPassword ? 'Hide' : 'Show'}
                      >
                        {showFinalPassword ? (
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 4.411m0 0L21 21" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <p className="text-center text-slate-500 text-xs">
                You can manage compounder credentials anytime from <span className="text-slate-300">Settings</span>.
              </p>

              <button
                onClick={handleNext}
                className="w-full py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold rounded-lg shadow-lg transition-all"
              >
                Go to Dashboard
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
