'use client';
import { useState, useEffect } from 'react';
import { authService } from '@/services/auth.service';
import { generateCredentialsTxt, downloadTxt } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';

export default function CompoundManagement() {
  const { user } = useAuth();
  const [compounderUsername, setCompounderUsername] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [mode, setMode] = useState<'view' | 'custom'>('view');
  const [customPassword, setCustomPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loadingAction, setLoadingAction] = useState(false);

  useEffect(() => {
    authService.getCompounder()
      .then((data) => setCompounderUsername(data.username))
      .catch(() => setError('Failed to load compounder info'))
      .finally(() => setIsLoading(false));
  }, []);

  const handleDownload = (password: string) => {
    if (!user) return;
    const txt = generateCredentialsTxt({
      doctorUsername: user.username,
      compoundUsername: compounderUsername,
      compoundPassword: password,
    });
    downloadTxt(txt, 'mediqueue_credentials.txt');
  };

  const handleSetCustom = async () => {
    if (customPassword.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (customPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setLoadingAction(true);
    setError('');
    setSuccess('');
    try {
      await authService.changeCompounderPassword(customPassword);
      setSuccess('Password updated successfully!');
      handleDownload(customPassword);
      setMode('view');
      setCustomPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError('Failed to update password');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleGenerate = async () => {
    if (!confirm('Are you sure you want to generate a new random password for the compounder?')) return;
    setLoadingAction(true);
    setError('');
    setSuccess('');
    try {
      const data = await authService.generateCompounderPassword();
      setSuccess('Random password generated successfully!');
      handleDownload(data.newPassword);
    } catch (err) {
      setError('Failed to generate password');
    } finally {
      setLoadingAction(false);
    }
  };

  if (isLoading) return <div className="text-slate-400">Loading compounder details...</div>;

  return (
    <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-6 shadow-xl max-w-2xl w-full">
      <h2 className="text-xl font-bold text-white mb-4">Compounder Access</h2>
      
      <div className="bg-slate-900 border border-slate-700 rounded-xl p-4 mb-6">
        <p className="text-sm text-slate-400 mb-1">Compounder Username</p>
        <p className="text-lg font-semibold text-white">{compounderUsername}</p>
      </div>

      {error && <div className="mb-4 p-3 bg-red-500/10 text-red-400 rounded-lg text-sm">{error}</div>}
      {success && <div className="mb-4 p-3 bg-green-500/10 text-green-400 rounded-lg text-sm">{success}</div>}

      {mode === 'view' ? (
        <div className="flex flex-col sm:flex-row gap-4">
          <button
            onClick={() => setMode('custom')}
            className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors flex-1"
          >
            Set Custom Password
          </button>
          <button
            onClick={handleGenerate}
            disabled={loadingAction}
            className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg transition-colors flex-1 disabled:opacity-50"
          >
            {loadingAction ? 'Generating...' : 'Generate Random Password'}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-slate-400 mb-1">New Password</label>
            <input
              type="password"
              value={customPassword}
              onChange={(e) => setCustomPassword(e.target.value)}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white"
            />
          </div>
          <div>
            <label className="block text-sm text-slate-400 mb-1">Confirm Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button
              onClick={handleSetCustom}
              disabled={loadingAction}
              className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg transition-colors flex-1"
            >
              {loadingAction ? 'Saving...' : 'Save & Download'}
            </button>
            <button
              onClick={() => {
                setMode('view');
                setError('');
                setCustomPassword('');
                setConfirmPassword('');
              }}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
