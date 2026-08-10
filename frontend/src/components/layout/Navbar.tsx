'use client';
import { useState, useRef, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/context/ThemeContext';
import { Role } from '@/types';
import Link from 'next/link';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsProfileOpen(false);
      }
    };
    if (isProfileOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isProfileOpen]);

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <nav className="border-b border-slate-300 dark:border-slate-800/80 bg-white/95 dark:bg-slate-900/80 backdrop-blur-md sticky top-0 z-50 transition-colors duration-200 shadow-sm dark:shadow-none">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/dashboard" className="flex items-center gap-3 group">
            {/* Plus sign logo */}
            <svg className="w-6 h-6 transform group-hover:scale-105 transition-transform duration-200" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="mq-plus-g" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#0284c7" />
                  <stop offset="100%" stopColor="#0d9488" />
                </linearGradient>
              </defs>
              {/* Vertical bar of plus */}
              <line x1="18" y1="5" x2="18" y2="31" stroke="url(#mq-plus-g)" strokeWidth="11" strokeLinecap="round" />
              {/* Horizontal bar of plus */}
              <line x1="5" y1="18" x2="31" y2="18" stroke="url(#mq-plus-g)" strokeWidth="11" strokeLinecap="round" />
            </svg>
            <span className="text-xl font-extrabold bg-gradient-to-r from-cyan-700 to-blue-700 dark:from-cyan-400 dark:to-blue-400 bg-clip-text text-transparent tracking-tight">
              MediQueue
            </span>
          </Link>

          {/* Date */}
          <div className="hidden md:block text-slate-700 dark:text-slate-400 text-sm font-bold">
            {today}
          </div>

          {/* Actions & User info */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Theme Toggle Button */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl text-slate-800 hover:text-black bg-slate-100 hover:bg-slate-200 dark:text-amber-400 dark:hover:text-amber-300 dark:bg-slate-800 dark:hover:bg-slate-700/80 border border-slate-300 dark:border-slate-700/60 transition-all duration-200 shadow-xs"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? (
                // Sun Icon (when in dark mode, click to go light)
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              ) : (
                // Moon Icon (when in light mode, click to go dark)
                <svg className="w-4 h-4 text-slate-900" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
            </button>

            {user && (
              <>
                {/* ── DOCTOR VIEW (Settings Button + Profile Dropdown) ── */}
                {user.role === Role.DOCTOR && (
                  <div className="flex items-center gap-2">
                    <Link
                      href="/settings"
                      className="p-2 text-slate-800 hover:text-black bg-slate-100 hover:bg-slate-200 dark:text-slate-400 dark:hover:text-white dark:bg-slate-800 dark:hover:bg-slate-700/80 border border-slate-300 dark:border-slate-700/60 rounded-xl transition-colors shadow-xs"
                      title="Settings"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </Link>

                    <div className="relative" ref={dropdownRef}>
                      <button
                        onClick={() => setIsProfileOpen((prev) => !prev)}
                        className="flex items-center gap-2 p-1.5 sm:px-3 sm:py-1.5 rounded-xl text-slate-900 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700/80 border border-slate-300 dark:border-slate-700/60 transition-all shadow-xs cursor-pointer"
                        aria-label="Doctor profile menu"
                        aria-expanded={isProfileOpen}
                      >
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-cyan-600 to-blue-700 text-white flex items-center justify-center text-xs font-black shrink-0">
                          {user.username.charAt(0).toUpperCase()}
                        </div>
                        <span className="hidden sm:inline text-slate-950 dark:text-white text-sm font-extrabold tracking-tight truncate max-w-[130px]">
                          Dr. {user.username.charAt(0).toUpperCase() + user.username.slice(1)}
                        </span>
                        <svg
                          className={`w-3.5 h-3.5 text-slate-600 dark:text-slate-400 transition-transform duration-200 ${
                            isProfileOpen ? 'rotate-180' : ''
                          }`}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>

                      {/* Doctor Profile Dropdown Menu */}
                      {isProfileOpen && (
                        <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-2xl shadow-xl py-2 z-50 animate-fade-in transition-colors">
                          <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800">
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">Signed in as</p>
                            <p className="text-slate-950 dark:text-white font-extrabold text-sm truncate mt-0.5">
                              Dr. {user.username.charAt(0).toUpperCase() + user.username.slice(1)}
                            </p>
                          </div>
                          <div className="p-1.5">
                            <button
                              onClick={() => {
                                setIsProfileOpen(false);
                                logout();
                              }}
                              className="w-full flex items-center gap-2.5 px-3 py-2 text-rose-700 dark:text-red-400 hover:bg-rose-50 dark:hover:bg-red-500/10 rounded-xl text-sm font-bold transition-colors text-left cursor-pointer"
                            >
                              <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                              </svg>
                              Logout
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* ── COMPOUNDER VIEW (Profile Dropdown with Logout inside) ── */}
                {user.role === Role.COMPOUNDER && (
                  <div className="relative" ref={dropdownRef}>
                    <button
                      onClick={() => setIsProfileOpen((prev) => !prev)}
                      className="flex items-center gap-2 p-1.5 sm:px-3 sm:py-1.5 rounded-xl text-slate-900 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700/80 border border-slate-300 dark:border-slate-700/60 transition-all shadow-xs cursor-pointer"
                      aria-label="Compounder profile menu"
                      aria-expanded={isProfileOpen}
                    >
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-teal-600 to-cyan-700 text-white flex items-center justify-center text-xs font-black shrink-0">
                        {user.username.charAt(0).toUpperCase()}
                      </div>
                      <span className="hidden sm:inline text-slate-950 dark:text-white text-sm font-bold truncate max-w-[120px]">
                        {user.username}
                      </span>
                      <svg
                        className={`w-3.5 h-3.5 text-slate-600 dark:text-slate-400 transition-transform duration-200 ${
                          isProfileOpen ? 'rotate-180' : ''
                        }`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>

                    {/* Compounder Profile Dropdown Menu */}
                    {isProfileOpen && (
                      <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-2xl shadow-xl py-2 z-50 animate-fade-in transition-colors">
                        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800">
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">Signed in as</p>
                          <p className="text-slate-950 dark:text-white font-extrabold text-sm truncate mt-0.5">{user.username}</p>
                          <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-black bg-teal-100 text-teal-900 border border-teal-300 dark:bg-teal-500/20 dark:text-teal-300 dark:border-teal-500/30">
                            Compounder
                          </span>
                        </div>
                        <div className="p-1.5">
                          <button
                            onClick={() => {
                              setIsProfileOpen(false);
                              logout();
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 text-rose-700 dark:text-red-400 hover:bg-rose-50 dark:hover:bg-red-500/10 rounded-xl text-sm font-bold transition-colors text-left cursor-pointer"
                          >
                            <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                            </svg>
                            Logout
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
