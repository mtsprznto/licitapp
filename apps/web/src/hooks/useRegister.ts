'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/auth.store';
import type { RegisterRequest } from '@licitapp/shared';
import type { AxiosError } from 'axios';

function extractApiError(err: unknown): string {
  const ax = err as AxiosError<{ message?: string | string[] }>;
  const msg = ax.response?.data?.message;
  if (Array.isArray(msg)) return msg[0] ?? 'Ocurrió un error inesperado';
  return msg ?? 'Ocurrió un error inesperado';
}

export function useRegister() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const register = useCallback(
    async (data: RegisterRequest) => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await authService.register(data);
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

  return { register, isLoading, error };
}
