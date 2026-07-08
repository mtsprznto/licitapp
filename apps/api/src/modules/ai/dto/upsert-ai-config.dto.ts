import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import type { AiProviderName } from '../entities/user-ai-config.entity';

export class UpsertAiConfigDto {
  @ApiProperty({ enum: ['bedrock', 'openai', 'anthropic'], example: 'bedrock' })
  @IsEnum(['bedrock', 'openai', 'anthropic'])
  provider!: AiProviderName;

  // Bedrock
  @ApiPropertyOptional({ description: 'AWS Access Key ID (se guardará encriptado)', maxLength: 128 })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  awsAccessKeyId?: string;

  @ApiPropertyOptional({ description: 'AWS Secret Access Key (se guardará encriptado)', maxLength: 256 })
  @IsOptional()
  @IsString()
  @MaxLength(256)
  awsSecretKey?: string;

  @ApiPropertyOptional({ description: 'Región AWS para Bedrock', example: 'us-east-1' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  @Matches(/^[a-z]{2}-[a-z]+-\d+$/, {
    message: 'awsRegion debe tener formato de región AWS (ej: us-east-1)',
  })
  awsRegion?: string;

  @ApiPropertyOptional({
    description: 'ID del modelo Bedrock. Si se omite se usa el default del servidor.',
    example: 'anthropic.claude-haiku-4-5-20251001-v1:0',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  bedrockModelId?: string;

  @ApiPropertyOptional({ description: 'Método de autenticación AWS', example: 'bearer_token' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  authMethod?: string;

  @ApiPropertyOptional({ description: 'Bearer token para Bedrock (se guardará encriptado)', maxLength: 1024 })
  @IsOptional()
  @IsString()
  @MaxLength(1024)
  bearerToken?: string;

  // OpenAI (futuro)
  @ApiPropertyOptional({ description: 'OpenAI API Key (se guardará encriptado)', maxLength: 256 })
  @IsOptional()
  @IsString()
  @MaxLength(256)
  openaiKey?: string;
}
