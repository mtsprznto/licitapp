'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';

type SyncState = 'idle' | 'loading' | 'success' | 'error';

export function SyncButton() {
  const [state, setState] = useState<SyncState>('idle');

  if (process.env.NODE_ENV !== 'development') return null;

  async function handleSync() {
    setState('loading');
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/v1'}/scraper/sync`,
        { method: 'POST' },
      );
      if (!res.ok) throw new Error('sync failed');
      setState('success');
      setTimeout(() => setState('idle'), 3000);
    } catch {
      setState('error');
      setTimeout(() => setState('idle'), 3000);
    }
  }

  const label: Record<SyncState, string> = {
    idle: 'Sincronizar',
    loading: 'Sincronizando...',
    success: 'Datos actualizados',
    error: 'Error al sincronizar',
  };

  const colorClass: Record<SyncState, string> = {
    idle: 'border-gray-200 text-gray-600 hover:bg-gray-50',
    loading: 'border-gray-200 text-gray-400 cursor-not-allowed',
    success: 'border-[#1D9E75]/30 text-[#1D9E75] bg-[#1D9E75]/5',
    error: 'border-red-200 text-red-600 bg-red-50',
  };

  return (
    <button
      onClick={handleSync}
      disabled={state === 'loading'}
      className={[
        'inline-flex items-center gap-1.5 text-xs border rounded-lg px-3 py-1.5 font-medium transition-colors',
        colorClass[state],
      ].join(' ')}
    >
      <RefreshCw
        size={12}
        className={state === 'loading' ? 'animate-spin' : ''}
      />
      {label[state]}
    </button>
  );
}
