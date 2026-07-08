import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * Almacena credenciales de terceros cifradas por usuario.
 *
 * Esquema de cifrado: AES-256-GCM
 *   - La key de cifrado (CREDENTIAL_ENCRYPTION_KEY) vive SOLO en el servidor (.env)
 *   - Se almacena: iv (hex) + authTag (hex) + ciphertext (hex)
 *   - El texto plano nunca se persiste
 *
 * Proveedores soportados: 'bedrock_aws', 'openai', 'anthropic'
 */
@Entity('user_credentials')
@Index(['userId', 'provider'], { unique: true })
export class UserCredential {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id', type: 'uuid' })
  @Index()
  userId!: string;

  /**
   * Identificador del servicio: 'bedrock_aws' | 'openai' | 'anthropic'
   */
  @Column({ type: 'varchar', length: 50 })
  provider!: string;

  /**
   * Payload cifrado. Formato:
   * { iv: string; tag: string; data: string }
   * Todos los campos son strings hex.
   */
  @Column({ name: 'encrypted_payload', type: 'jsonb' })
  encryptedPayload!: EncryptedBlob;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, string> | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}

export interface EncryptedBlob {
  iv: string;   // 24 chars hex (12 bytes)
  tag: string;  // 32 chars hex (16 bytes)
  data: string; // variable, hex
}
