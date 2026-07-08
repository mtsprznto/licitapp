import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';

export interface Licitacion {
  id: string;
  mercadopublico_id: string;
  titulo: string;
  descripcion: string | null;
  organismo_nombre: string | null;
  fecha_publicacion: string | null;
  fecha_cierre: string | null;
  estado: string;
  tipo_proceso: string | null;
  monto_estimado: string | null;
  region: string | null;
  categoria: string | null;
  bases_url: string | null;
  created_at: string;
  updated_at: string;
  synced_at: string | null;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface LicitacionesResponse {
  data: Licitacion[];
  pagination: PaginationMeta;
}

export interface LicitacionFilters {
  page?: number;
  limit?: number;
  search?: string;
  sector?: string;
  region?: string;
  estado?: string;
  monto_min?: number | string;
  monto_max?: number | string;
}

export function useLicitaciones(filters: LicitacionFilters = {}) {
  // Strip empty string params so they don't pollute the query string
  const cleanFilters = Object.fromEntries(
    Object.entries(filters).filter(([, v]) => v !== '' && v !== undefined && v !== null),
  );

  return useQuery<LicitacionesResponse>({
    queryKey: ['licitaciones', cleanFilters],
    queryFn: async () => {
      const { data } = await apiClient.get<LicitacionesResponse>('/licitaciones', {
        params: cleanFilters,
      });
      return data;
    },
    staleTime: 30_000,
    retry: 1,
  });
}

export function useLicitacion(id: string) {
  return useQuery<Licitacion>({
    queryKey: ['licitacion', id],
    queryFn: async () => {
      const { data } = await apiClient.get<Licitacion>(`/licitaciones/${id}`);
      return data;
    },
    enabled: Boolean(id),
    staleTime: 60_000,
    retry: 1,
  });
}

export function useLicitacionesRecomendadas() {
  return useQuery<Licitacion[]>({
    queryKey: ['licitaciones', 'recomendadas'],
    queryFn: async () => {
      const { data } = await apiClient.get<Licitacion[]>('/licitaciones/recomendadas');
      return data;
    },
    staleTime: 60_000,
    retry: 1,
  });
}
