import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { AnalysisResult } from '../providers/ai-provider.interface';

@Entity('ai_analyses')
@Index(['licitacionId'])
@Index(['usuarioId'])
export class AiAnalysis {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  /** UUID de la licitación analizada (FK lógica, no enforce para evitar acoplamiento) */
  @Column({ name: 'licitacion_id', type: 'uuid', nullable: true })
  licitacionId!: string | null;

  /** Usuario que solicitó el análisis */
  @Column({ name: 'usuario_id', type: 'uuid' })
  usuarioId!: string;

  /** Tipo de análisis: extraccion_bases, riesgo, precio... */
  @Column({ type: 'varchar', length: 50, default: 'extraccion_bases' })
  tipo!: string;

  /** Proveedor de IA utilizado (bedrock-claude-haiku, openai-gpt4...) */
  @Column({ name: 'ai_provider', type: 'varchar', length: 100 })
  aiProvider!: string;

  /** Resultado estructurado del análisis */
  @Column({ type: 'jsonb' })
  contenido!: AnalysisResult;

  /** Tokens consumidos (para monitoreo de costos) */
  @Column({ name: 'tokens_usados', type: 'int', nullable: true })
  tokensUsados!: number | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
