export type AnalisisTipo =
  | 'extraccion_bases'
  | 'analisis_riesgos'
  | 'recomendacion_precio'
  | 'borrador_propuesta';

export type RiesgoImpacto = 'alto' | 'medio' | 'bajo';

export interface Riesgo {
  titulo: string;
  descripcion: string;
  impacto: RiesgoImpacto;
}

export interface ChecklistItem {
  item: string;
  cumple: boolean;
}

export interface CriterioEvaluacion {
  criterio: string;
  ponderacion: number;
}

export interface PrecioRecomendado {
  min: number;
  max: number;
  sugerido: number;
}

export interface ContenidoAnalisis {
  resumen_ejecutivo?: string;
  requisitos_tecnicos?: string[];
  requisitos_administrativos?: string[];
  criterios_evaluacion?: CriterioEvaluacion[];
  riesgos?: Riesgo[];
  checklist?: ChecklistItem[];
  precio_recomendado?: PrecioRecomendado;
  borrador_propuesta?: string;
}

export interface AiAnalysis {
  id: string;
  licitacion_id: string | null;
  usuario_id: string;
  tipo: AnalisisTipo;
  contenido: ContenidoAnalisis | null;
  tokens_utilizados: number | null;
  modelo_utilizado: string | null;
  created_at: string;
}
