'use client';
import { useState, useEffect } from 'react';
import { authService } from '@/services/auth.service';
import { useAuth } from '@/hooks/useAuth';
import type { CompoundInfo, DoctorInfo } from '@/types';

const MAX_COMPOUNDERS = 5;

// ── Icon Components ─────────────────────────────────────────────────────────

const PencilIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
  </svg>
);

const EyeIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
  </svg>
);

const EyeOffIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 4.411m0 0L21 21" />
  </svg>
);

const TrashIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);

const CheckIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
  </svg>
);

const XIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const PlusIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
  </svg>
);

// ── Confirmation Dialog ─────────────────────────────────────────────────────

interface ConfirmDialogState {
  title: string;
  message: string;
  highlightedText?: string;
  confirmLabel: string;
  confirmClass?: string;
  onConfirm: () => Promise<void>;
}

function ConfirmDialog({
  title,
  message,
  highlightedText,
  confirmLabel,
  confirmClass,
  onConfirm,
  onCancel,
}: ConfirmDialogState & { onCancel: () => void }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleConfirm = async () => {
    setLoading(true);
    setError('');
    try {
      await onConfirm();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Operation failed. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 dark:bg-slate-950/80 backdrop-blur-sm p-4 animate-fade-in">
      <div className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-2xl p-6 shadow-2xl space-y-4 transition-colors duration-200">
        <h3 className="text-lg font-bold text-slate-950 dark:text-white">{title}</h3>
        <p className="text-slate-700 dark:text-slate-300 text-sm leading-relaxed">
          {message}
          {highlightedText && (
            <span className="text-slate-950 dark:text-white font-bold block mt-1 font-mono bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded text-sm border border-slate-300 dark:border-slate-700">
              {highlightedText}
            </span>
          )}
        </p>
        {error && (
          <div className="flex items-center gap-2 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg px-3 py-2">
            <XIcon className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" />
            <p className="text-red-600 dark:text-red-400 text-xs font-bold">{error}</p>
          </div>
        )}
        <div className="flex gap-3 pt-1">
          <button
            onClick={onCancel}
            disabled={loading}
            className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 disabled:opacity-50 text-slate-800 dark:text-white text-sm font-bold rounded-xl transition-colors border border-slate-300 dark:border-transparent"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={loading}
            className={`flex-1 py-2.5 text-white text-sm font-bold rounded-xl transition-colors disabled:opacity-50 shadow-sm ${
              confirmClass || 'bg-cyan-600 hover:bg-cyan-500'
            }`}
          >
            {loading ? 'Please wait…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Skeleton Loader ─────────────────────────────────────────────────────────

function SectionSkeleton() {
  return (
    <div className="bg-white dark:bg-slate-800/50 border border-slate-300 dark:border-slate-700/50 rounded-2xl p-6 animate-pulse space-y-4 shadow-sm">
      <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-1/4" />
      <div className="h-8 bg-slate-200 dark:bg-slate-700/60 rounded-xl w-1/2" />
    </div>
  );
}

// ── Main Component ──────────────────────────────────────────────────────────

export default function CompoundManagement() {
  const { user, updateUser } = useAuth();

  // ── Data state ──────────────────────────────────────────────────────────
  const [doctorInfo, setDoctorInfo] = useState<DoctorInfo | null>(null);
  const [compounders, setCompounders] = useState<CompoundInfo[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // ── Global feedback ─────────────────────────────────────────────────────
  const [globalSuccess, setGlobalSuccess] = useState('');

  // ── Doctor name editing ─────────────────────────────────────────────────
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');

  // ── Compounder row editing ──────────────────────────────────────────────
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editMode, setEditMode] = useState<'username' | 'password'>('username');
  const [editInput, setEditInput] = useState('');
  const [editError, setEditError] = useState('');

  // ── Session-known plain passwords (id → plain text) ─────────────────────
  const [knownPasswords, setKnownPasswords] = useState<Map<string, string>>(new Map());
  const [visiblePasswordIds, setVisiblePasswordIds] = useState<Set<string>>(new Set());

  // ── Add compounder form ─────────────────────────────────────────────────
  const [showAddForm, setShowAddForm] = useState(false);
  const [addPassword, setAddPassword] = useState('');
  const [addConfirm, setAddConfirm] = useState('');
  const [addError, setAddError] = useState('');
  const [addLoading, setAddLoading] = useState(false);
  const [showAddPwd, setShowAddPwd] = useState(false);
  const [showAddConfirmPwd, setShowAddConfirmPwd] = useState(false);

  // ── Confirmation dialog ─────────────────────────────────────────────────
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);

  // ── Load ────────────────────────────────────────────────────────────────
  useEffect(() => {
    Promise.all([authService.getDoctorInfo(), authService.getCompounders()])
      .then(([doc, comps]) => {
        setDoctorInfo(doc);
        setCompounders(comps);
        // Pre-populate known passwords from API
        const pwdMap = new Map<string, string>();
        comps.forEach((c) => {
          if (c.plainPassword) pwdMap.set(c.id, c.plainPassword);
        });
        setKnownPasswords(pwdMap);
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  const flashSuccess = (msg: string) => {
    setGlobalSuccess(msg);
    setTimeout(() => setGlobalSuccess(''), 3500);
  };

  // ── Derived ─────────────────────────────────────────────────────────────
  const atMax = compounders.length >= MAX_COMPOUNDERS;

  // Preview username for the next compounder to be created
  const nextCompounderUsername = (() => {
    const base = doctorInfo?.username ?? '';
    const existingUsernames = compounders.map((c) => c.username);
    for (let i = 1; i <= MAX_COMPOUNDERS; i++) {
      const candidate = `${base}_c${i}`;
      if (!existingUsernames.includes(candidate)) return candidate;
    }
    return `${base}_c${compounders.length + 1}`;
  })();

  // Doctor display name helpers
  const rawDisplayName = doctorInfo?.displayName || doctorInfo?.username || user?.username || '';
  const displayedDrName = rawDisplayName.startsWith('Dr.') ? rawDisplayName : `Dr. ${rawDisplayName}`;

  // ── Doctor name handlers ─────────────────────────────────────────────────

  const startEditName = () => {
    const stripped = rawDisplayName.startsWith('Dr. ')
      ? rawDisplayName.slice(4)
      : rawDisplayName.startsWith('Dr.')
      ? rawDisplayName.slice(3)
      : rawDisplayName;
    setNameInput(stripped);
    setIsEditingName(true);
  };

  const handleSaveName = () => {
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    const proposed = trimmed.startsWith('Dr.') ? trimmed : `Dr. ${trimmed}`;
    setConfirmDialog({
      title: 'Change Display Name',
      message: 'Are you sure you want to change your name to',
      highlightedText: proposed,
      confirmLabel: 'Confirm',
      onConfirm: async () => {
        await authService.changeDoctorDisplayName(proposed);
        setDoctorInfo((prev) => (prev ? { ...prev, displayName: proposed } : prev));
        if (user) updateUser({ ...user, displayName: proposed });
        setIsEditingName(false);
        setConfirmDialog(null);
        flashSuccess('Display name updated successfully.');
      },
    });
  };

  // ── Compounder username handlers ─────────────────────────────────────────

  const startEditUsername = (comp: CompoundInfo) => {
    setEditingId(comp.id);
    setEditMode('username');
    setEditInput(comp.username);
    setEditError('');
  };

  const handleSaveUsername = (comp: CompoundInfo) => {
    const trimmed = editInput.trim();
    if (!trimmed || trimmed === comp.username) { cancelEdit(); return; }
    setConfirmDialog({
      title: 'Change Username',
      message: 'Are you sure you want to change the username to',
      highlightedText: trimmed,
      confirmLabel: 'Confirm',
      onConfirm: async () => {
        await authService.changeCompounderUsernameById(comp.id, trimmed);
        setCompounders((prev) => prev.map((c) => (c.id === comp.id ? { ...c, username: trimmed } : c)));
        cancelEdit();
        setConfirmDialog(null);
        flashSuccess(`Username changed to "${trimmed}".`);
      },
    });
  };

  // ── Compounder password handlers ─────────────────────────────────────────

  const startEditPassword = (comp: CompoundInfo) => {
    setEditingId(comp.id);
    setEditMode('password');
    setEditInput('');
    setEditError('');
  };

  const handleSavePassword = (comp: CompoundInfo) => {
    const trimmed = editInput;
    if (!trimmed) { setEditError('Password cannot be empty.'); return; }
    if (trimmed.length < 6) { setEditError('Password must be at least 6 characters.'); return; }
    setConfirmDialog({
      title: 'Change Password',
      message: `Are you sure you want to change the password for ${comp.username} to`,
      highlightedText: trimmed,
      confirmLabel: 'Confirm',
      onConfirm: async () => {
        const result = await authService.changeCompounderPasswordById(comp.id, trimmed);
        setKnownPasswords((prev) => new Map(prev).set(comp.id, result.plainPassword));
        cancelEdit();
        setConfirmDialog(null);
        flashSuccess(`Password for "${comp.username}" updated.`);
      },
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditInput('');
    setEditError('');
  };

  // ── Password visibility ──────────────────────────────────────────────────

  const toggleVisible = (id: string) => {
    setVisiblePasswordIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  // ── Delete handler ───────────────────────────────────────────────────────

  const handleDelete = (comp: CompoundInfo) => {
    setConfirmDialog({
      title: 'Delete Compounder',
      message: 'Are you sure you want to delete compounder',
      highlightedText: comp.username,
      confirmLabel: 'Delete',
      confirmClass: 'bg-red-600 hover:bg-red-500',
      onConfirm: async () => {
        await authService.deleteCompounder(comp.id);
        setCompounders((prev) => prev.filter((c) => c.id !== comp.id));
        setKnownPasswords((prev) => { const n = new Map(prev); n.delete(comp.id); return n; });
        setConfirmDialog(null);
        flashSuccess(`Compounder "${comp.username}" deleted.`);
      },
    });
  };

  // ── Add compounder handler ───────────────────────────────────────────────

  const handleAddCompounder = async () => {
    setAddError('');
    if (addPassword.length < 6) { setAddError('Password must be at least 6 characters.'); return; }
    if (addPassword !== addConfirm) { setAddError('Passwords do not match.'); return; }
    setAddLoading(true);
    try {
      const newComp = await authService.addCompounder(addPassword);
      setCompounders((prev) => [...prev, newComp]);
      setKnownPasswords((prev) => new Map(prev).set(newComp.id, addPassword));
      setShowAddForm(false);
      setAddPassword('');
      setAddConfirm('');
      flashSuccess(`Compounder "${newComp.username}" created successfully.`);
    } catch (err: any) {
      setAddError(err?.response?.data?.message || 'Failed to create compounder.');
    } finally {
      setAddLoading(false);
    }
  };

  const resetAddForm = () => {
    setShowAddForm(false);
    setAddPassword('');
    setAddConfirm('');
    setAddError('');
    setShowAddPwd(false);
    setShowAddConfirmPwd(false);
  };

  // ── Render ───────────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <div className="space-y-6">
        <SectionSkeleton />
        <SectionSkeleton />
      </div>
    );
  }

  return (
    <>
      {confirmDialog && (
        <ConfirmDialog {...confirmDialog} onCancel={() => setConfirmDialog(null)} />
      )}

      <div className="space-y-6">

        {/* Global success toast */}
        {globalSuccess && (
          <div className="flex items-center gap-2.5 bg-emerald-50 dark:bg-green-500/10 border border-emerald-300 dark:border-green-500/25 text-emerald-900 dark:text-green-400 rounded-xl px-4 py-3 text-sm font-bold animate-fade-in shadow-xs">
            <CheckIcon className="w-4 h-4 shrink-0 text-emerald-700 dark:text-green-400" />
            {globalSuccess}
          </div>
        )}

        {/* ── Section 1: Doctor Information ─────────────────────────────── */}
        <section className="bg-white dark:bg-slate-800/50 border border-slate-300 dark:border-slate-700/50 rounded-2xl p-6 shadow-sm dark:shadow-xl transition-colors duration-200">
          <p className="text-xs font-bold text-slate-700 dark:text-slate-400 uppercase tracking-wider mb-4">
            Doctor Information
          </p>

          <div className="flex items-center gap-3 min-h-[2.75rem]">
            {isEditingName ? (
              <div className="flex items-center gap-2 flex-1">
                <span className="text-slate-950 dark:text-white font-black text-2xl shrink-0">Dr.</span>
                <input
                  autoFocus
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSaveName();
                    if (e.key === 'Escape') setIsEditingName(false);
                  }}
                  placeholder="Your name"
                  className="flex-1 min-w-0 px-3.5 py-2 bg-slate-50 dark:bg-slate-900 border-2 border-cyan-600 dark:border-cyan-500/50 rounded-xl text-slate-950 dark:text-white text-xl font-extrabold placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/30 transition-all"
                />
                <button onClick={handleSaveName} title="Save" className="p-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl transition-colors shrink-0 shadow-sm">
                  <CheckIcon />
                </button>
                <button onClick={() => setIsEditingName(false)} title="Cancel" className="p-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-white rounded-xl transition-colors shrink-0 border border-slate-300 dark:border-transparent">
                  <XIcon />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <h2 className="text-2xl font-extrabold text-slate-950 dark:text-white tracking-tight">{displayedDrName}</h2>
                <button
                  onClick={startEditName}
                  title="Edit display name"
                  className="p-1.5 text-slate-600 hover:text-slate-950 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-700 rounded-lg transition-colors shrink-0"
                >
                  <PencilIcon className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </section>

        {/* ── Section 2: Compounder Management ──────────────────────────── */}
        <section className="bg-white dark:bg-slate-800/50 border border-slate-300 dark:border-slate-700/50 rounded-2xl p-6 shadow-sm dark:shadow-xl transition-colors duration-200">
          <div className="flex items-center justify-between mb-5">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-400 uppercase tracking-wider">
              Compounder Management
            </p>
            <span className="text-xs font-bold text-slate-800 dark:text-slate-400 bg-slate-100 dark:bg-slate-700/50 border border-slate-300 dark:border-slate-700 px-2.5 py-1 rounded-full">
              {compounders.length} / {MAX_COMPOUNDERS}
            </span>
          </div>

          {/* Compounder list */}
          {compounders.length === 0 ? (
            <p className="text-slate-600 dark:text-slate-500 text-sm text-center py-8 font-medium">No compounders found.</p>
          ) : (
            <div className="space-y-3 mb-5">
              {compounders.map((comp, index) => {
                const isDefaultComp = index === 0;
                const isEditingThis = editingId === comp.id;
                const isPasswordVisible = visiblePasswordIds.has(comp.id);
                const knownPwd = knownPasswords.get(comp.id);

                return (
                  <div
                    key={comp.id}
                    className={`border rounded-xl p-4 transition-all ${
                      isEditingThis
                        ? 'border-cyan-500 dark:border-cyan-500/40 bg-cyan-50/50 dark:bg-slate-800/80 shadow-md shadow-cyan-100 dark:shadow-cyan-500/5'
                        : 'border-slate-300 dark:border-slate-700/60 bg-slate-50/70 dark:bg-slate-900/40 hover:border-slate-400 dark:hover:border-slate-600/60'
                    }`}
                  >
                    {/* Row header */}
                    <div className="flex items-center justify-between mb-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-cyan-100 dark:bg-gradient-to-br dark:from-cyan-500/20 dark:to-blue-600/20 border border-cyan-300 dark:border-cyan-500/20 flex items-center justify-center shrink-0">
                          <span className="text-cyan-900 dark:text-cyan-400 text-xs font-extrabold">{index + 1}</span>
                        </div>
                        {isDefaultComp && (
                          <span className="text-xs font-bold text-cyan-900 dark:text-cyan-400 bg-cyan-100 dark:bg-cyan-500/10 border border-cyan-300 dark:border-cyan-500/20 px-2.5 py-0.5 rounded-full">
                            Default
                          </span>
                        )}
                      </div>
                      {!isDefaultComp && !isEditingThis && (
                        <button
                          onClick={() => handleDelete(comp)}
                          title={`Delete ${comp.username}`}
                          className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:text-slate-600 dark:hover:text-red-400 dark:hover:bg-red-500/10 rounded-lg transition-colors"
                        >
                          <TrashIcon />
                        </button>
                      )}
                    </div>

                    {/* Username & Password fields */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                      {/* Username */}
                      <div>
                        <p className="text-xs text-slate-600 dark:text-slate-500 mb-1.5 font-bold">Username</p>
                        {isEditingThis && editMode === 'username' ? (
                          <div className="space-y-2">
                            <input
                              autoFocus
                              type="text"
                              value={editInput}
                              onChange={(e) => { setEditInput(e.target.value); setEditError(''); }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveUsername(comp);
                                if (e.key === 'Escape') cancelEdit();
                              }}
                              className="w-full px-3 py-2 bg-white dark:bg-slate-950 border-2 border-cyan-600 dark:border-cyan-500/50 rounded-lg text-slate-950 dark:text-white text-sm font-mono font-bold focus:outline-none focus:ring-2 focus:ring-cyan-500/30"
                            />
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleSaveUsername(comp)}
                                className="flex-1 py-1.5 text-xs bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg transition-colors font-bold shadow-xs"
                              >
                                Save
                              </button>
                              <button
                                onClick={cancelEdit}
                                className="px-3 py-1.5 text-xs bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-white rounded-lg transition-colors border border-slate-300 dark:border-transparent font-bold"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="text-slate-950 dark:text-white text-sm font-mono font-bold">
                              {comp.username}
                            </span>
                            {!(isEditingThis && editMode === 'password') && (
                              <button
                                onClick={() => startEditUsername(comp)}
                                title="Edit username"
                                className="p-1 text-slate-500 hover:text-cyan-700 hover:bg-cyan-50 dark:text-slate-500 dark:hover:text-cyan-400 dark:hover:bg-cyan-500/10 rounded-md transition-colors shrink-0"
                              >
                                <PencilIcon className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Password */}
                      <div>
                        <p className="text-xs text-slate-600 dark:text-slate-500 mb-1.5 font-bold">Password</p>
                        {isEditingThis && editMode === 'password' ? (
                          <div className="space-y-2">
                            <input
                              autoFocus
                              type="password"
                              value={editInput}
                              onChange={(e) => { setEditInput(e.target.value); setEditError(''); }}
                              onKeyDown={(e) => { if (e.key === 'Escape') cancelEdit(); }}
                              placeholder="New password (min 6 chars)"
                              className="w-full px-3 py-2 bg-white dark:bg-slate-950 border-2 border-cyan-600 dark:border-cyan-500/50 rounded-lg text-slate-950 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/30 placeholder-slate-400 dark:placeholder-slate-600 font-bold"
                            />
                            {editError && (
                              <p className="text-red-600 dark:text-red-400 text-xs font-bold">{editError}</p>
                            )}
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleSavePassword(comp)}
                                className="flex-1 py-1.5 text-xs bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg transition-colors font-bold shadow-xs"
                              >
                                Save
                              </button>
                              <button
                                onClick={cancelEdit}
                                className="px-3 py-1.5 text-xs bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-white rounded-lg transition-colors border border-slate-300 dark:border-transparent font-bold"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="text-slate-950 dark:text-slate-200 text-sm font-mono tracking-widest font-extrabold">
                              {isPasswordVisible && knownPwd ? knownPwd : '••••••'}
                            </span>
                            {/* Eye toggle right next to password text */}
                            <button
                              onClick={() => knownPwd && toggleVisible(comp.id)}
                              title={
                                knownPwd
                                  ? isPasswordVisible
                                    ? 'Hide password'
                                    : 'Show password'
                                  : 'Password not available — set a new one using the edit button'
                              }
                              className={`p-1 rounded-md transition-colors shrink-0 ${
                                knownPwd
                                  ? 'text-slate-600 hover:text-slate-950 hover:bg-slate-200/80 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-700 cursor-pointer'
                                  : 'text-slate-300 dark:text-slate-700 cursor-default'
                              }`}
                            >
                              {isPasswordVisible ? (
                                <EyeOffIcon className="w-3.5 h-3.5" />
                              ) : (
                                <EyeIcon className="w-3.5 h-3.5" />
                              )}
                            </button>
                            {/* Change password pencil right next to eye icon */}
                            {!(isEditingThis && editMode === 'username') && (
                              <button
                                onClick={() => startEditPassword(comp)}
                                title="Change password"
                                className="p-1 text-slate-500 hover:text-cyan-700 hover:bg-cyan-50 dark:text-slate-500 dark:hover:text-cyan-400 dark:hover:bg-cyan-500/10 rounded-md transition-colors shrink-0"
                              >
                                <PencilIcon className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Add Compounder */}
          {showAddForm ? (
            <div className="border-2 border-cyan-500/40 dark:border-cyan-500/30 bg-slate-50/80 dark:bg-slate-900/60 rounded-xl p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-slate-950 dark:text-white">New Compounder</p>
                <button
                  onClick={resetAddForm}
                  className="p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-200 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-700 rounded-lg transition-colors"
                >
                  <XIcon />
                </button>
              </div>

              {/* Auto-generated username preview */}
              <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-4 py-2.5">
                <p className="text-xs text-slate-600 dark:text-slate-400 mb-0.5 font-bold">Username (auto-generated)</p>
                <p className="text-cyan-800 dark:text-cyan-400 font-mono text-sm font-extrabold">{nextCompounderUsername}</p>
              </div>

              {/* Password fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-400 mb-1.5">Password</label>
                  <div className="relative">
                    <input
                      type={showAddPwd ? 'text' : 'password'}
                      value={addPassword}
                      onChange={(e) => { setAddPassword(e.target.value); setAddError(''); }}
                      placeholder="Min 6 characters"
                      className="w-full px-3 py-2 pr-9 bg-white dark:bg-slate-950 border border-slate-400/80 dark:border-slate-600 rounded-lg text-slate-950 dark:text-white text-sm font-bold focus:outline-none focus:ring-2 focus:ring-cyan-500/30 placeholder-slate-400 dark:placeholder-slate-600 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAddPwd((p) => !p)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900 dark:text-slate-500 dark:hover:text-white transition-colors"
                    >
                      {showAddPwd ? <EyeOffIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-400 mb-1.5">Confirm Password</label>
                  <div className="relative">
                    <input
                      type={showAddConfirmPwd ? 'text' : 'password'}
                      value={addConfirm}
                      onChange={(e) => { setAddConfirm(e.target.value); setAddError(''); }}
                      placeholder="Repeat password"
                      className="w-full px-3 py-2 pr-9 bg-white dark:bg-slate-950 border border-slate-400/80 dark:border-slate-600 rounded-lg text-slate-950 dark:text-white text-sm font-bold focus:outline-none focus:ring-2 focus:ring-cyan-500/30 placeholder-slate-400 dark:placeholder-slate-600 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAddConfirmPwd((p) => !p)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900 dark:text-slate-500 dark:hover:text-white transition-colors"
                    >
                      {showAddConfirmPwd ? <EyeOffIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {addError && (
                <div className="flex items-center gap-2 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg px-3 py-2">
                  <XIcon className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" />
                  <p className="text-red-600 dark:text-red-400 text-xs font-bold">{addError}</p>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={resetAddForm}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-white text-sm font-bold rounded-lg transition-colors border border-slate-300 dark:border-transparent"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddCompounder}
                  disabled={addLoading}
                  className="flex-1 py-2 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-sm font-bold rounded-lg transition-colors shadow-sm"
                >
                  {addLoading ? 'Creating…' : 'Create Compounder'}
                </button>
              </div>
            </div>
          ) : (
            <div>
              <button
                id="add-compounder-btn"
                onClick={() => !atMax && setShowAddForm(true)}
                disabled={atMax}
                className={`w-full py-3 rounded-xl text-sm font-bold border transition-all flex items-center justify-center gap-2 ${
                  atMax
                    ? 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-700/40 dark:bg-slate-800/20 dark:text-slate-600 cursor-not-allowed'
                    : 'border-dashed border-slate-400 bg-white hover:bg-slate-100 hover:border-slate-500 text-slate-900 dark:border-slate-600 dark:bg-slate-800/20 dark:hover:bg-slate-700/30 dark:hover:border-slate-500 dark:text-slate-300 dark:hover:text-white shadow-xs'
                }`}
              >
                <PlusIcon className="w-4 h-4" />
                Add Compounder
              </button>
              {atMax && (
                <p className="text-center text-slate-600 dark:text-slate-600 text-xs mt-2 font-bold">
                  Maximum of {MAX_COMPOUNDERS} compounders can be created for one doctor.
                </p>
              )}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
