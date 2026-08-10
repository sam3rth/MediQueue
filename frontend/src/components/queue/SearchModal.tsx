'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import { queueService } from '@/services/queue.service';
import type { PatientSearchResult, Gender } from '@/types';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return 'Unknown';
  const d = new Date(dateStr + 'T00:00:00Z');
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function GenderBadge({ gender }: { gender: Gender | null }) {
  if (!gender) return null;
  const styles: Record<string, string> = {
    MALE: 'bg-blue-100 text-blue-950 border-blue-300 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20',
    FEMALE: 'bg-pink-100 text-pink-950 border-pink-300 dark:bg-pink-500/10 dark:text-pink-400 dark:border-pink-500/20',
    OTHER: 'bg-slate-200 text-slate-950 border-slate-300 dark:bg-slate-500/10 dark:text-slate-400 dark:border-slate-500/20',
  };
  return (
    <span className={`px-1.5 py-0.5 rounded text-xs border font-extrabold ${styles[gender] ?? styles.OTHER}`}>
      {gender.charAt(0) + gender.slice(1).toLowerCase()}
    </span>
  );
}

export default function SearchModal({ isOpen, onClose }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PatientSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Focus input when modal opens
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setResults([]);
      setHasSearched(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  const handleSearch = useCallback((value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!value.trim()) {
      setResults([]);
      setHasSearched(false);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    debounceRef.current = setTimeout(async () => {
      try {
        const data = await queueService.searchPatients(value.trim());
        setResults(data);
        setHasSearched(true);
      } catch {
        setResults([]);
        setHasSearched(true);
      } finally {
        setIsSearching(false);
      }
    }, 300);
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    setQuery(v);
    handleSearch(v);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] bg-slate-900/50 dark:bg-slate-950/80 backdrop-blur-sm px-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden transition-colors duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-300 dark:border-slate-700/60 bg-slate-50 dark:bg-transparent">
          <svg className="w-4 h-4 text-slate-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={handleChange}
            placeholder="Search by name or phone..."
            className="flex-1 bg-transparent text-slate-950 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 text-sm font-bold focus:outline-none"
          />
          {isSearching ? (
            <svg className="w-4 h-4 text-cyan-600 dark:text-cyan-400 animate-spin shrink-0" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
          ) : (
            <button
              onClick={onClose}
              className="p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-200 dark:text-slate-500 dark:hover:text-white dark:hover:bg-slate-800 rounded-lg transition-colors shrink-0"
              aria-label="Close search"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Results */}
        <div className="max-h-[60vh] overflow-y-auto">
          {!query.trim() && (
            <div className="px-4 py-10 text-center text-slate-600 dark:text-slate-400 text-sm font-medium">
              Search by patient name or phone number
            </div>
          )}

          {query.trim() && hasSearched && results.length === 0 && !isSearching && (
            <div className="px-4 py-10 text-center space-y-2">
              <svg className="w-10 h-10 text-slate-400 dark:text-slate-700 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-slate-700 dark:text-slate-400 text-sm font-bold">No patients found for <span className="text-slate-950 dark:text-slate-200 font-black">"{query}"</span></p>
            </div>
          )}

          {results.length > 0 && (
            <div className="p-3 space-y-2">
              {results.map((patient) => (
                <div
                  key={patient.id}
                  className="flex items-center gap-3 px-4 py-3 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/50 rounded-xl transition-colors"
                >
                  {/* Avatar */}
                  <div className="w-9 h-9 rounded-full bg-cyan-100 dark:bg-gradient-to-br dark:from-cyan-500/20 dark:to-blue-600/20 border border-cyan-300 dark:border-cyan-500/30 flex items-center justify-center shrink-0">
                    <span className="text-cyan-900 dark:text-cyan-400 text-xs font-black">
                      {patient.name.charAt(0).toUpperCase()}
                    </span>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-slate-950 dark:text-white text-sm font-black truncate">{patient.name}</span>
                      {patient.age && (
                        <span className="text-slate-700 dark:text-slate-400 text-xs font-bold">{patient.age}y</span>
                      )}
                      <GenderBadge gender={patient.gender} />
                    </div>
                    {patient.phone && (
                      <p className="text-slate-900 dark:text-slate-400 text-xs mt-0.5 font-mono font-bold">{patient.phone}</p>
                    )}
                  </div>

                  {/* Date of visit */}
                  <div className="text-right shrink-0">
                    <p className="text-xs text-slate-500 dark:text-slate-500 font-bold">Last visit</p>
                    <p className="text-xs text-slate-950 dark:text-slate-300 font-black mt-0.5">
                      {formatDate(patient.lastVisit)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
