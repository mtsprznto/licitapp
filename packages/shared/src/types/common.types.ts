export interface ApiError {
  statusCode: number;
  error: string;
  message: string;
  details?: Array<{ field: string; message: string }>;
  timestamp: string;
  path: string;
}

export interface SavedSearch {
  id: string;
  userId: string;
  nombre: string | null;
  criterios: Record<string, unknown>;
  alertEnabled: boolean;
  alertFrequency: 'inmediata' | 'diaria' | 'semanal';
  lastRunAt: string | null;
  createdAt: string;
}

export interface Alerta {
  id: string;
  userId: string;
  licitacionId: string | null;
  savedSearchId: string | null;
  tipo: 'nueva_licitacion' | 'cambio_estado' | 'proxima_cerrar' | 'recordatorio';
  estado: 'pendiente' | 'enviada' | 'leida';
  createdAt: string;
  sentAt: string | null;
}
