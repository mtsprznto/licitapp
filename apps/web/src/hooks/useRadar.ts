'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { proveedorService, type PerfilProveedor } from '@/services/proveedor.service';

// ─── Query keys ───────────────────────────────────────────────────────────────

export const radarKeys = {
  all: ['radar'] as const,
  list: (limit: number) => ['radar', 'list', limit] as const,
  perfil: () => ['radar', 'perfil'] as const,
};

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useRadar(limit = 20) {
  return useQuery({
    queryKey: radarKeys.list(limit),
    queryFn: () => proveedorService.getRadar(limit),
    staleTime: 5 * 60 * 1000,       // 5 min
    refetchInterval: 5 * 60 * 1000, // auto-refresh cada 5 min
    retry: 1,
  });
}

export function usePerfil() {
  return useQuery({
    queryKey: radarKeys.perfil(),
    queryFn: () => proveedorService.getPerfil(),
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
}

export function useUpdatePerfil() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (data: Partial<PerfilProveedor>) => proveedorService.updatePerfil(data),
    onSuccess: () => {
      // Invalidar perfil y radar para que refetch con el nuevo perfil
      qc.invalidateQueries({ queryKey: radarKeys.perfil() });
      qc.invalidateQueries({ queryKey: ['radar'] });
    },
  });
}
