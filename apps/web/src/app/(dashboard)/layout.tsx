'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth.store';
import { Sidebar } from '@/components/layouts/Sidebar';
import { Header } from '@/components/layouts/Header';

function Spinner() {
  return (
    <div className="min-h-[100dvh] bg-[#F1EFE8] flex items-center justify-center">
      <span className="h-6 w-6 animate-spin rounded-full border-2 border-[#185FA5]/30 border-t-[#185FA5]" />
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isAuthenticated, _hasHydrated } = useAuthStore();

  useEffect(() => {
    // Solo redirigir DESPUÉS de que Zustand haya hidratado desde localStorage.
    // Sin este guard, Ctrl+R causa logout falso porque el primer render del
    // cliente tiene isAuthenticated=false (aún no leyó localStorage).
    if (_hasHydrated && !isAuthenticated) {
      router.replace('/login');
    }
  }, [_hasHydrated, isAuthenticated, router]);

  // Mientras Zustand hidrata mostrar spinner — no decidir nada todavía
  if (!_hasHydrated) return <Spinner />;

  // Hidratado pero sin sesión: spinner mientras se ejecuta el redirect
  if (!isAuthenticated) return <Spinner />;

  return (
    <div className="flex h-screen">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
