import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export type AiProviderName = 'bedrock' | 'openai' | 'anthropic';

@Entity('user_ai_config')
export class UserAiConfig {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index({ unique: true })
  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @Column({ type: 'varchar', length: 50, default: 'bedrock' })
  provider!: AiProviderName;

  // AWS Bedrock — valores guardados encriptados (formato iv:authTag:ciphertext en base64)
  @Column({ name: 'aws_access_key_id_enc', type: 'text', nullable: true })
  awsAccessKeyIdEnc!: string | null;

  @Column({ name: 'aws_secret_key_enc', type: 'text', nullable: true })
  awsSecretKeyEnc!: string | null;

  @Column({ name: 'aws_region', type: 'varchar', length: 50, default: 'us-east-1' })
  awsRegion!: string;

  @Column({ name: 'bedrock_model_id', type: 'varchar', length: 200, nullable: true })
  bedrockModelId!: string | null;

  // Bedrock Bearer Token (alternativa a access_key)
  @Column({ name: 'bearer_token_enc', type: 'text', nullable: true })
  bearerTokenEnc!: string | null;

  @Column({ name: 'auth_method', type: 'varchar', length: 50, nullable: true })
  authMethod!: string | null;

  // OpenAI (futuro)
  @Column({ name: 'openai_key_enc', type: 'text', nullable: true })
  openaiKeyEnc!: string | null;

  /** true cuando el usuario configuró y verificó con éxito la conexión */
  @Column({ name: 'is_active', type: 'boolean', default: false })
  isActive!: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
