'use client';

import { LogOut, ChevronDown } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

export function Header() {
  const { user, logout, isLoading } = useAuth();

  // Iniciales para el avatar
  const initials = user?.name
    ? user.name
        .split(' ')
        .slice(0, 2)
        .map((n) => n[0])
        .join('')
        .toUpperCase()
    : '?';

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center px-6 justify-between shrink-0">
      <div />

      <div className="flex items-center gap-3">
        {user && (
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-2 text-sm">
              <span className="text-gray-700 font-medium hidden sm:block">{user.name}</span>
              <ChevronDown size={14} className="text-gray-400 hidden sm:block" />
            </div>
            <div
              aria-label={`Avatar de ${user.name}`}
              className="h-8 w-8 rounded-full bg-[#185FA5]/15 text-[#185FA5] text-xs font-bold flex items-center justify-center select-none"
            >
              {initials}
            </div>
          </div>
        )}

        <button
          onClick={logout}
          disabled={isLoading}
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
          className={[
            'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-gray-500',
            'border border-gray-200 transition-colors hover:bg-gray-50 hover:text-gray-700',
            'active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#185FA5]',
            isLoading ? 'cursor-not-allowed opacity-50' : '',
          ].join(' ')}
        >
          <LogOut size={14} />
          <span className="hidden sm:block">Salir</span>
        </button>
      </div>
    </header>
  );
}
