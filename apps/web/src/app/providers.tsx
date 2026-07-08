'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { useState, useEffect, useRef } from 'react';
import { useAuthStore } from '@/store/auth.store';
import axios from 'axios';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/v1';

// Decodifica exp del JWT sin verificar firma
function getTokenExp(token: string): number | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const decoded = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return typeof decoded.exp === 'number' ? decoded.exp : null;
  } catch {
    return null;
  }
}

/**
 * SessionGuard: al montar la app, verifica si el token en localStorage
 * expiró o está a punto de expirar y hace refresh silencioso.
 *
 * Esto resuelve el caso "cerré el browser, volví después de 1h":
 *   - Token expirado → refresh con cookie httpOnly → nuevo token → sesión continúa
 *   - Cookie expirada (>7 días) → logout limpio sin flash de contenido
 *   - Token válido → nada que hacer
 */
function SessionGuard({ children }: { children: React.ReactNode }) {
  const { token, setAuth, clearAuth, _hasHydrated } = useAuthStore();
  const refreshAttempted = useRef(false);

  useEffect(() => {
    // Esperar hidratación de Zustand antes de evaluar
    if (!_hasHydrated) return;
    // Solo intentar refresh una vez por montaje
    if (refreshAttempted.current) return;
    refreshAttempted.current = true;

    async function checkAndRefresh() {
      // Sin token en store → no hay sesión, nada que hacer
      if (!token) return;

      const exp = getTokenExp(token);
      const nowSec = Math.floor(Date.now() / 1000);

      // Si el token tiene más de 5 min de vida → no hacer nada
      if (exp && exp - nowSec > 300) return;

      // Token expirado o a punto de expirar → intentar refresh silencioso
      try {
        const res = await axios.post<{ accessToken: string }>(
          `${BASE_URL}/auth/refresh`,
          {},
          { withCredentials: true },
        );
        const newToken = res.data.accessToken;
        localStorage.setItem('accessToken', newToken);

        // Actualizar el store con el nuevo token manteniendo el user actual
        const currentUser = useAuthStore.getState().user;
        if (currentUser) {
          setAuth(currentUser, newToken);
        }
      } catch {
        // Refresh falló (cookie expirada o inválida) → logout limpio
        clearAuth();
      }
    }

    checkAndRefresh();
  }, [_hasHydrated, token, setAuth, clearAuth]);

  return <>{children}</>;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            retry: 1,
            // Refetch automático cuando el usuario vuelve a la pestaña
            refetchOnWindowFocus: true,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <SessionGuard>
        {children}
      </SessionGuard>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
