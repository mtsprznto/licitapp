'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/auth.store';
import type { AxiosError } from 'axios';

function extractApiError(err: unknown): string {
  const ax = err as AxiosError<{ message?: string | string[] }>;
  const msg = ax.response?.data?.message;
  if (Array.isArray(msg)) return msg[0] ?? 'Ocurrió un error inesperado';
  return msg ?? 'Ocurrió un error inesperado';
}

export function useAuth() {
  const router = useRouter();
  const { user, isAuthenticated, setAuth, clearAuth } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = useCallback(
    async (email: string, password: string) => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await authService.login({ email, password });
        setAuth(res.user, res.accessToken);
        router.push('/dashboard');
      } catch (err) {
        setError(extractApiError(err));
      } finally {
        setIsLoading(false);
      }
    },
    [router, setAuth],
  );

  const logout = useCallback(async () => {
    setIsLoading(true);
    try {
      await authService.logout();
    } catch {
      // silenciar error de red — igual limpiamos estado local
    } finally {
      clearAuth();
      setIsLoading(false);
      router.push('/login');
    }
  }, [router, clearAuth]);

  return { user, isAuthenticated, isLoading, error, login, logout };
}
