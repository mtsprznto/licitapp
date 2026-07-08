import { apiClient } from '@/lib/api-client';

// ─── Types ────────────────────────────────────────────────────────────────────

export type EstadoHabilidad = 'HÁBIL' | 'INHÁBIL' | 'EN REVISIÓN' | 'SIN INFORMACIÓN';

export interface RadarItem {
  id: string;
  mercadopublico_id: string;
  titulo: string;
  organismo_nombre: string | null;
  estado: string;
  monto_estimado: string | null;
  region: string | null;
  categoria: string | null;
  fecha_cierre: string | null;
  bases_url: string | null;
  score: number;
  razones: string[];
}

export interface PerfilProveedor {
  rubros: string[];
  regiones: string[];
  palabrasClave: string[];
  montoMin: number | null;
  montoMax: number | null;
  rutEmpresa: string | null;
  estadoHabilidad: EstadoHabilidad | null;
}

// ─── Service ──────────────────────────────────────────────────────────────────

export const proveedorService = {
  async getPerfil(): Promise<PerfilProveedor | null> {
    try {
      const { data } = await apiClient.get<PerfilProveedor>('/proveedores/perfil');
      return data;
    } catch {
      return null;
    }
  },

  async updatePerfil(payload: Partial<PerfilProveedor>): Promise<PerfilProveedor> {
    const { data } = await apiClient.put<PerfilProveedor>('/proveedores/perfil', payload);
    return data;
  },

  async getRadar(limit = 20): Promise<RadarItem[]> {
    const { data } = await apiClient.get<RadarItem[]>('/proveedores/radar', {
      params: { limit },
    });
    return data;
  },
};
