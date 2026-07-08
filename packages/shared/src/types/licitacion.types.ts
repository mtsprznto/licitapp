export type LicitacionEstado = 'vigente' | 'cerrada' | 'adjudicada' | 'suspendida' | 'anulada';

export type LicitacionTipo =
  | 'licitacion_publica'
  | 'compra_agil'
  | 'trato_directo'
  | 'consulta_mercado';

export interface Licitacion {
  id: string;
  mercadopublico_id: string;
  titulo: string;
  descripcion: string | null;
  organismo_nombre: string | null;
  fecha_publicacion: string;
  fecha_cierre: string;
  estado: LicitacionEstado;
  tipo_proceso: LicitacionTipo;
  monto_estimado: number | null;
  monto_adjudicado: number | null;
  region: string | null;
  categoria: string | null;
  bases_url: string | null;
  resumen_ejecutivo: string | null;
  created_at: string;
  synced_at: string | null;
}

export interface LicitacionFilters {
  page?: number;
  limit?: number;
  search?: string;
  sector?: string;
  region?: string;
  estado?: LicitacionEstado;
  monto_min?: number;
  monto_max?: number;
  sort?: 'fecha_cierre' | 'monto' | 'relevancia';
  order?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}
