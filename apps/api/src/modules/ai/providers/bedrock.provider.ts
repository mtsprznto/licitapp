import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  BedrockRuntimeClient,
  ConverseCommand,
} from '@aws-sdk/client-bedrock-runtime';
import type { AiProvider, AnalysisRequest, AnalysisResult } from './ai-provider.interface';
import {
  LICITACION_SYSTEM_PROMPT,
  buildUserPrompt,
} from '../prompts/licitacion-analysis';
import { CredentialsService } from '../../credentials/credentials.service';

// Claude Haiku 4.5 via Bedrock Converse API
// Precio: $0.80/1M input · $4.00/1M output
// Alternativa más barata: amazon.nova-lite-v1:0 ($0.06/$0.24 /1M)
const BEDROCK_MODEL_ID = 'anthropic.claude-haiku-4-5-20251001-v1:0';
const MAX_TOKENS = 2048;

/**
 * Credenciales Bedrock del usuario — 3 métodos soportados:
 *   1. bearerToken   → AWS_BEARER_TOKEN_BEDROCK (Claude Code / tokens temporales)
 *   2. accessKey     → AWS_ACCESS_KEY_ID + AWS_SECRET_ACCESS_KEY (IAM User)
 *   3. iamRole       → sin credenciales explícitas (EC2/Lambda con IAM Role)
 */
export interface BedrockCredentials {
  authMethod: 'bearer_token' | 'access_key' | 'iam_role';
  // Método 1: Bearer Token
  bearerToken?: string;
  // Método 2: Access Key
  awsAccessKeyId?: string;
  awsSecretAccessKey?: string;
  // Compartido
  awsRegion?: string;
  modelId?: string; // override del modelo por usuario
}

@Injectable()
export class BedrockProvider implements AiProvider {
  readonly nombre = 'bedrock-claude-haiku';
  private readonly logger = new Logger(BedrockProvider.name);
  private readonly fallbackRegion: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly credentialsService: CredentialsService,
  ) {
    this.fallbackRegion = configService.get<string>('AWS_REGION', 'us-east-1');
  }

  async analizar(req: AnalysisRequest): Promise<AnalysisResult> {
    const { client, modelId } = await this.resolveClient(req.usuarioId);
    const userContent = buildUserPrompt(req);

    const command = new ConverseCommand({
      modelId,
      system: [{ text: LICITACION_SYSTEM_PROMPT }],
      messages: [{ role: 'user', content: [{ text: userContent }] }],
      inferenceConfig: { maxTokens: MAX_TOKENS, temperature: 0.1 },
    });

    const response = await client.send(command);
    const text = response.output?.message?.content?.[0]?.text ?? '';
    const tokensUsados =
      (response.usage?.inputTokens ?? 0) + (response.usage?.outputTokens ?? 0);

    this.logger.log(
      `Bedrock analysis: ${tokensUsados} tokens (model: ${BEDROCK_MODEL_ID})`,
    );

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error(`Bedrock no retornó JSON válido: ${text.slice(0, 200)}`);
    }

    const result = JSON.parse(jsonMatch[0]) as AnalysisResult;
    result.tokensUsados = tokensUsados;
    return result;
  }

  /**
   * Resuelve el cliente Bedrock y el modelo a usar.
   *
   * Prioridad de credenciales:
   *   1. Credenciales del usuario (DB cifrada) — cualquier método configurado
   *   2. Bearer Token del servidor (AWS_BEARER_TOKEN_BEDROCK)
   *   3. Access Keys del servidor (AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY)
   *   4. IAM Role del servidor (EC2/Lambda — sin config explícita)
   */
  private async resolveClient(usuarioId?: string): Promise<{ client: BedrockRuntimeClient; modelId: string }> {
    const region = this.fallbackRegion;

    // 1. Credenciales propias del usuario
    if (usuarioId) {
      try {
        const creds = await this.credentialsService.getDecrypted<BedrockCredentials>(
          usuarioId, 'bedrock_aws',
        );
        const modelId = creds.modelId ?? BEDROCK_MODEL_ID;
        const client = this.buildClient(creds, region);
        this.logger.debug(`Usuario [${usuarioId}] usa credenciales propias (${creds.authMethod})`);
        return { client, modelId };
      } catch {
        this.logger.debug(`Usuario [${usuarioId}] sin credenciales propias — usando servidor`);
      }
    }

    // 2. Bearer Token del servidor (AWS_BEARER_TOKEN_BEDROCK)
    const bearerToken = this.configService.get<string>('AWS_BEARER_TOKEN_BEDROCK');
    if (bearerToken) {
      this.logger.debug('Usando AWS_BEARER_TOKEN_BEDROCK del servidor');
      return {
        modelId: BEDROCK_MODEL_ID,
        client: new BedrockRuntimeClient({
          region,
          token: { token: bearerToken },
        }),
      };
    }

    // 3 + 4. Access Keys del servidor o IAM Role (SDK resuelve automáticamente)
    this.logger.debug('Usando credenciales AWS del servidor (env vars / IAM role)');
    return {
      modelId: BEDROCK_MODEL_ID,
      client: new BedrockRuntimeClient({ region }),
    };
  }

  /** Construye el cliente según el authMethod de las credenciales */
  private buildClient(creds: BedrockCredentials, fallbackRegion: string): BedrockRuntimeClient {
    const region = creds.awsRegion ?? fallbackRegion;

    if (creds.authMethod === 'bearer_token' && creds.bearerToken) {
      return new BedrockRuntimeClient({ region, token: { token: creds.bearerToken } });
    }

    if (creds.authMethod === 'access_key' && creds.awsAccessKeyId && creds.awsSecretAccessKey) {
      return new BedrockRuntimeClient({
        region,
        credentials: { accessKeyId: creds.awsAccessKeyId, secretAccessKey: creds.awsSecretAccessKey },
      });
    }

    // iam_role o fallback: SDK resuelve automáticamente
    return new BedrockRuntimeClient({ region });
  }
}
