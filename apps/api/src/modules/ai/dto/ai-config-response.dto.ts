import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { AiProviderName } from '../entities/user-ai-config.entity';

/**
 * DTO de respuesta para configuración de IA del usuario.
 * Nunca expone las API keys — solo metadatos e indicadores booleanos.
 */
export class AiConfigResponseDto {
  @ApiProperty({ enum: ['bedrock', 'openai', 'anthropic'] })
  provider!: AiProviderName;

  @ApiPropertyOptional({ example: 'us-east-1' })
  awsRegion!: string | null;

  @ApiPropertyOptional({ example: 'anthropic.claude-haiku-4-5-20251001-v1:0' })
  bedrockModelId!: string | null;

  @ApiProperty({ description: 'true si las keys de AWS están configuradas' })
  hasAwsKeys!: boolean;

  @ApiPropertyOptional({ description: 'true si hay Bearer Token configurado' })
  hasBearerToken?: boolean;

  @ApiPropertyOptional({ example: 'bearer_token' })
  authMethod?: string | null;

  @ApiProperty({ description: 'true si la key de OpenAI está configurada' })
  hasOpenaiKey!: boolean;

  @ApiProperty({ description: 'true cuando el usuario verificó la conexión con éxito' })
  isActive!: boolean;

  @ApiProperty()
  configuredAt!: Date;
}
