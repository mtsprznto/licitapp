import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export const SUPPORTED_PROVIDERS = ['bedrock_aws', 'openai', 'anthropic'] as const;
export type CredentialProvider = (typeof SUPPORTED_PROVIDERS)[number];

export class BedrockAwsPayloadDto {
  @ApiProperty({ description: 'AWS Access Key ID (solo para dev; en prod usar IAM role)' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  awsAccessKeyId!: string;

  @ApiProperty({ description: 'AWS Secret Access Key' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(256)
  awsSecretAccessKey!: string;

  @ApiPropertyOptional({ default: 'us-east-1' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  awsRegion?: string;
}

export class UpsertCredentialDto {
  @ApiProperty({
    enum: SUPPORTED_PROVIDERS,
    description: 'Proveedor de IA',
  })
  @IsIn(SUPPORTED_PROVIDERS)
  provider!: CredentialProvider;

  @ApiProperty({
    description:
      'Payload con las credenciales en texto plano. ' +
      'Para bedrock_aws: { awsAccessKeyId, awsSecretAccessKey, awsRegion? }. ' +
      'El servidor lo cifra inmediatamente — nunca se almacena en texto plano.',
  })
  @IsObject()
  payload!: Record<string, string>;
}

export class CredentialStatusDto {
  @ApiProperty()
  provider!: string;

  @ApiProperty({ description: 'true si el usuario tiene credencial configurada' })
  configured!: boolean;

  @ApiPropertyOptional({ description: 'Metadata no sensible (region, hint del account, etc.)' })
  metadata?: Record<string, string> | null;

  @ApiProperty()
  updatedAt!: Date | null;
}

// Necesario para que class-transformer no lo marque como unused
export { ValidateNested, Type };
