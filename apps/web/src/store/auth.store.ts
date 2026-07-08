'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@licitapp/shared';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  // Flag que se activa cuando Zustand termina de hidratar desde localStorage.
  // Esencial para evitar logout falso en Ctrl+R: el primer render del servidor
  // no tiene acceso a localStorage, por lo que isAuthenticated=false hasta
  // que el cliente hidrata. Sin este flag, el layout ve "no auth" y redirige.
  _hasHydrated: boolean;
  setAuth: (user: User, jwt: string) => void;
  clearAuth: () => void;
  setLoading: (v: boolean) => void;
  setHasHydrated: (v: boolean) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      _hasHydrated: false,

      setAuth: (user, jwt) => {
        localStorage.setItem('accessToken', jwt);
        set({ user, token: jwt, isAuthenticated: true });
      },

      clearAuth: () => {
        localStorage.removeItem('accessToken');
        set({ user: null, token: null, isAuthenticated: false });
      },

      setLoading: (v) => set({ isLoading: v }),
      setHasHydrated: (v) => set({ _hasHydrated: v }),
    }),
    {
      name: 'licitapp-auth',
      // Zustand llama onRehydrateStorage cuando termina de leer localStorage
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
