import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatTime(dateString: string): string {
  return new Date(dateString).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateTime(dateString: string): string {
  return new Date(dateString).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function generateCredentialsTxt(data: {
  doctorUsername: string;
  compoundUsername: string;
  compoundPassword: string;
  generatedOn?: string;
}): string {
  const now = data.generatedOn || new Date().toLocaleString('en-IN');
  return [
    '------------------------------------------------',
    '      MediQueue — Compounder Credentials        ',
    '------------------------------------------------',
    '',
    `Generated On       : ${now}`,
    '',
    `Doctor Username    : ${data.doctorUsername}`,
    `Compounder Username: ${data.compoundUsername}`,
    `Compounder Password: ${data.compoundPassword}`,
    '',
    '------------------------------------------------',
    'KEEP THIS FILE SAFE. Do not share with others.',
    '------------------------------------------------',
  ].join('\n');
}

export function downloadTxt(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
