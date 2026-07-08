export interface AnalysisRequest {
  texto: string;
  licitacionId?: string;
  tipo?: string;
  organismo?: string;
  /** ID del usuario autenticado — usado para resolver credenciales propias */
  usuarioId?: string;
}

export interface RequisitoAnalizado {
  tipo: 'tecnico' | 'administrativo' | 'financiero';
  descripcion: string;
  obligatorio: boolean;
}

export interface RiesgoAnalizado {
  nivel: 'alto' | 'medio' | 'bajo';
  descripcion: string;
  mitigacion: string;
}

export interface CriterioEvaluacion {
  nombre: string;
  ponderacion: number;
}

export interface AnalysisResult {
  resumen: string;
  requisitos: RequisitoAnalizado[];
  riesgos: RiesgoAnalizado[];
  criterios: CriterioEvaluacion[];
  plazo_dias: number | null;
  precio_recomendado: { min: number; max: number; sugerido: number } | null;
  checklist: Array<{ item: string; cumple: boolean | null }>;
  score_complejidad: number;
  recomendacion: 'postular' | 'evaluar' | 'no_postular';
  razon_recomendacion: string;
  proveedor_id?: string;
  tokensUsados?: number;
}

export interface AiProvider {
  readonly nombre: string;
  analizar(req: AnalysisRequest): Promise<AnalysisResult>;
}
