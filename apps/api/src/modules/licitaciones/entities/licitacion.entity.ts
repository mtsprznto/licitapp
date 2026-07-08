import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('licitaciones')
@Index(['estado', 'fecha_cierre'])
export class Licitacion {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 100, unique: true })
  mercadopublico_id!: string;

  @Column({ type: 'text' })
  titulo!: string;

  @Column({ type: 'text', nullable: true })
  descripcion!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  organismo_nombre!: string | null;

  @Column({ type: 'date', nullable: true })
  fecha_publicacion!: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  fecha_cierre!: Date | null;

  @Column({ type: 'varchar', length: 50, default: 'vigente' })
  @Index()
  estado!: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  tipo_proceso!: string | null;

  @Column({ type: 'decimal', precision: 15, scale: 2, nullable: true })
  monto_estimado!: number | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  @Index()
  region!: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  @Index()
  categoria!: string | null;

  @Column({ type: 'text', nullable: true })
  bases_url!: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at!: Date;

  @Column({ type: 'timestamptz', nullable: true })
  synced_at!: Date | null;
}
