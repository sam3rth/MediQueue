'use client';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import Link from 'next/link';
import { authService } from '@/services/auth.service';
import { useTheme } from '@/context/ThemeContext';
import type { RegisterResponse } from '@/types';

interface FormData {
  username: string;
  password: string;
}

interface RegisterFormProps {
  onSuccess: (result: RegisterResponse) => void;
}

export default function RegisterForm({ onSuccess }: RegisterFormProps) {
  const [error, setError] = useState('');
  const { theme, toggleTheme } = useTheme();
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>();

  const password = watch('password') || '';
  const username = watch('username') || '';

  const getPasswordStrength = () => {
    let score = 0;
    if (password.length > 5) score++;
    if (password.length > 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
  };

  const strength = getPasswordStrength();
  const strengthColor =
    strength <= 2 ? 'bg-red-500' : strength <= 4 ? 'bg-amber-500' : 'bg-emerald-500';

  const onSubmit = async (data: FormData) => {
    setError('');
    try {
      const result = await authService.register(data.username, data.password);
      onSuccess(result);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Registration failed.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-4 relative transition-colors duration-200">
      {/* Theme toggle in top corner */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
        <button
          onClick={toggleTheme}
          className="p-2.5 rounded-xl text-slate-800 hover:text-black bg-white hover:bg-slate-100 dark:text-amber-400 dark:hover:text-amber-300 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700/60 transition-all duration-200 shadow-xs"
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle color theme"
        >
          {theme === 'dark' ? (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          ) : (
            <svg className="w-4 h-4 text-slate-900" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
            </svg>
          )}
        </button>
      </div>

      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-600 to-blue-600 dark:from-cyan-500 dark:to-blue-600 mb-4 shadow-lg shadow-cyan-600/20 dark:shadow-cyan-500/25">
            <svg className="w-8 h-8 text-white" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
              <line x1="18" y1="5" x2="18" y2="31" stroke="white" strokeWidth="9" strokeLinecap="round" />
              <line x1="5" y1="18" x2="31" y2="18" stroke="white" strokeWidth="9" strokeLinecap="round" />
            </svg>
          </div>
          <h1 className="text-3xl font-black text-slate-950 dark:text-white tracking-tight">Register</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1 font-bold text-sm">Create your MediQueue account</p>
        </div>

        <div className="bg-white dark:bg-slate-800/50 border border-slate-300 dark:border-slate-700/50 rounded-2xl p-8 shadow-xl dark:shadow-2xl backdrop-blur-sm transition-colors duration-200">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label className="block text-xs font-black text-slate-800 dark:text-slate-300 uppercase tracking-wider mb-2">Doctor Username</label>
              <input
                {...register('username', { required: 'Username is required', minLength: { value: 3, message: 'Minimum 3 characters' } })}
                type="text"
                placeholder="Enter doctor username"
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-300 dark:border-slate-600/50 rounded-xl text-slate-950 dark:text-white font-bold placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-cyan-500/30 focus:border-cyan-600 dark:focus:border-cyan-500 transition-all text-sm"
              />
              {errors.username && <p className="mt-1 text-xs text-red-600 dark:text-red-400 font-bold">{errors.username.message}</p>}
              {username.length >= 3 && (
                <p className="mt-2 text-xs text-slate-700 dark:text-slate-400 font-bold">
                  Default compounder username will be: <span className="text-cyan-800 dark:text-cyan-400 font-black">{username}_c1</span>
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-black text-slate-800 dark:text-slate-300 uppercase tracking-wider mb-2">Password</label>
              <input
                {...register('password', { required: 'Password is required', minLength: { value: 6, message: 'Minimum 6 characters' } })}
                type="password"
                placeholder="Enter password"
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-300 dark:border-slate-600/50 rounded-xl text-slate-950 dark:text-white font-bold placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-cyan-500/30 focus:border-cyan-600 dark:focus:border-cyan-500 transition-all text-sm"
              />
              {password && (
                <div className="mt-2 flex gap-1 h-1.5">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className={`flex-1 rounded-full ${i < strength ? strengthColor : 'bg-slate-300 dark:bg-slate-700'}`} />
                  ))}
                </div>
              )}
              {errors.password && <p className="mt-1 text-xs text-red-600 dark:text-red-400 font-bold">{errors.password.message}</p>}
            </div>

            {error && (
              <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-xl p-3 text-red-700 dark:text-red-400 text-sm font-bold">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:opacity-50 text-white font-extrabold rounded-xl transition-all shadow-md shadow-cyan-600/20"
            >
              {isSubmitting ? 'Registering...' : 'Register'}
            </button>
          </form>

          <p className="mt-6 text-center text-slate-700 dark:text-slate-400 text-sm font-bold">
            Already have an account?{' '}
            <Link href="/login" className="text-cyan-700 dark:text-cyan-400 hover:text-cyan-900 dark:hover:text-cyan-300 font-black transition-colors">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
