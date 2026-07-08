import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('perfil_proveedor')
export class PerfilProveedor {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id', type: 'uuid' })
  @Index({ unique: true })
  userId!: string;

  /** Rubros de interés: "TI", "Consultoría", "Salud", etc. */
  @Column({ type: 'jsonb', default: '[]' })
  rubros!: string[];

  /** Regiones de interés */
  @Column({ type: 'jsonb', default: '[]' })
  regiones!: string[];

  /** Palabras clave para matching en título/descripción */
  @Column({ type: 'jsonb', default: '[]', name: 'palabras_clave' })
  palabrasClave!: string[];

  /** Monto mínimo de interés en CLP */
  @Column({ type: 'bigint', nullable: true, name: 'monto_min' })
  montoMin!: number | null;

  /** Monto máximo de interés en CLP */
  @Column({ type: 'bigint', nullable: true, name: 'monto_max' })
  montoMax!: number | null;

  /** RUT del proveedor para consultar habilidad en ChileCompra */
  @Column({ type: 'varchar', length: 20, nullable: true, name: 'rut_empresa' })
  rutEmpresa!: string | null;

  /**
   * Estado de habilidad cacheado desde ChileCompra.
   * Valores posibles: 'HÁBIL' | 'INHÁBIL' | 'EN REVISIÓN' | 'SIN INFORMACIÓN'
   * Se actualiza diariamente.
   */
  @Column({ type: 'varchar', length: 50, nullable: true, name: 'estado_habilidad' })
  estadoHabilidad!: string | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'habilidad_updated_at' })
  habilidadUpdatedAt!: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
