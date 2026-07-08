import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime';
import { EncryptionService } from './encryption.service';
import { UserAiConfig } from './entities/user-ai-config.entity';
import type { AiConfigResponseDto } from './dto/ai-config-response.dto';
import type { UpsertAiConfigDto } from './dto/upsert-ai-config.dto';

const BEDROCK_DEFAULT_MODEL = 'anthropic.claude-haiku-4-5-20251001-v1:0';

export interface DecryptedAiConfig {
  provider: string;
  awsAccessKeyId?: string;
  awsSecretKey?: string;
  awsRegion: string;
  bedrockModelId?: string;
  openaiKey?: string;
  bearerToken?: string;
  authMethod?: string;
}

@Injectable()
export class UserAiConfigService {
  private readonly logger = new Logger(UserAiConfigService.name);

  constructor(
    @InjectRepository(UserAiConfig)
    private readonly repo: Repository<UserAiConfig>,
    private readonly encryption: EncryptionService,
    private readonly configService: ConfigService,
  ) {}

  async getConfig(userId: string): Promise<UserAiConfig | null> {
    return this.repo.findOne({ where: { userId } });
  }

  async upsertConfig(userId: string, dto: UpsertAiConfigDto): Promise<AiConfigResponseDto> {
    let config = await this.repo.findOne({ where: { userId } });

    if (!config) {
      config = this.repo.create({ userId });
    }

    config.provider = dto.provider;

    if (dto.awsRegion !== undefined) {
      config.awsRegion = dto.awsRegion;
    }

    if (dto.bedrockModelId !== undefined) {
      config.bedrockModelId = dto.bedrockModelId ?? null;
    }

    // Encriptar keys sólo si se envían nuevas
    if (dto.awsAccessKeyId !== undefined && dto.awsAccessKeyId !== '') {
      config.awsAccessKeyIdEnc = this.encryption.encrypt(dto.awsAccessKeyId);
    }

    if (dto.awsSecretKey !== undefined && dto.awsSecretKey !== '') {
      config.awsSecretKeyEnc = this.encryption.encrypt(dto.awsSecretKey);
    }

    if (dto.openaiKey !== undefined && dto.openaiKey !== '') {
      config.openaiKeyEnc = this.encryption.encrypt(dto.openaiKey);
    }

    if (dto.bearerToken !== undefined && dto.bearerToken !== '') {
      config.bearerTokenEnc = this.encryption.encrypt(dto.bearerToken);
    }

    if (dto.authMethod !== undefined) {
      config.authMethod = dto.authMethod;
    }

    // Cambiar configuración invalida la verificación anterior
    config.isActive = false;

    await this.repo.save(config);

    this.logger.log(`Config AI guardada [userId=${userId}] [provider=${config.provider}]`);

    return this.toResponseDto(config);
  }

  /**
   * Hace una llamada de prueba mínima al proveedor configurado.
   * Si tiene éxito → isActive = true.
   */
  async verifyAndActivate(
    userId: string,
  ): Promise<{ ok: boolean; error?: string }> {
    const config = await this.repo.findOne({ where: { userId } });

    if (!config) {
      throw new NotFoundException('No hay configuración de IA para este usuario.');
    }

    try {
      if (config.provider === 'bedrock') {
        await this.verifyBedrock(config);
      } else {
        return { ok: false, error: `Verificación para '${config.provider}' aún no implementada.` };
      }

      config.isActive = true;
      await this.repo.save(config);

      this.logger.log(`Config AI verificada [userId=${userId}] [provider=${config.provider}]`);
      return { ok: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.warn(`Verificación AI fallida [userId=${userId}]: ${msg}`);
      config.isActive = false;
      await this.repo.save(config);
      return { ok: false, error: msg };
    }
  }

  async deleteConfig(userId: string): Promise<void> {
    const config = await this.repo.findOne({ where: { userId } });

    if (!config) {
      throw new NotFoundException('No hay configuración de IA para este usuario.');
    }

    await this.repo.remove(config);
    this.logger.log(`Config AI eliminada [userId=${userId}]`);
  }

  /**
   * Retorna las credenciales desencriptadas para uso INTERNO del servicio AI.
   * Nunca exponer via HTTP.
   */
  async getDecryptedConfig(userId: string): Promise<DecryptedAiConfig | null> {
    const config = await this.repo.findOne({ where: { userId } });

    if (!config) {
      return null;
    }

    const result: DecryptedAiConfig = {
      provider: config.provider,
      awsRegion: config.awsRegion,
    };

    if (config.awsAccessKeyIdEnc) {
      result.awsAccessKeyId = this.encryption.decrypt(config.awsAccessKeyIdEnc);
    }

    if (config.awsSecretKeyEnc) {
      result.awsSecretKey = this.encryption.decrypt(config.awsSecretKeyEnc);
    }

    if (config.bedrockModelId) {
      result.bedrockModelId = config.bedrockModelId;
    }

    if (config.openaiKeyEnc) {
      result.openaiKey = this.encryption.decrypt(config.openaiKeyEnc);
    }

    if (config.bearerTokenEnc) {
      result.bearerToken = this.encryption.decrypt(config.bearerTokenEnc);
    }

    if (config.authMethod) {
      result.authMethod = config.authMethod;
    }

    return result;
  }

  toResponseDto(config: UserAiConfig): AiConfigResponseDto {
    return {
      provider: config.provider,
      awsRegion: config.awsRegion ?? null,
      bedrockModelId: config.bedrockModelId ?? null,
      hasAwsKeys: !!(config.awsAccessKeyIdEnc && config.awsSecretKeyEnc),
      hasBearerToken: !!config.bearerTokenEnc,
      authMethod: config.authMethod ?? null,
      hasOpenaiKey: !!config.openaiKeyEnc,
      isActive: config.isActive,
      configuredAt: config.updatedAt,
    };
  }

  // -------------------------------------------------------------------------
  // Helpers privados

  private async verifyBedrock(config: UserAiConfig): Promise<void> {
    const region = config.awsRegion ?? this.configService.get<string>('AWS_REGION', 'us-east-1');
    const modelId = config.bedrockModelId ?? BEDROCK_DEFAULT_MODEL;

    let client: BedrockRuntimeClient;

    if (config.authMethod === 'bearer_token' && config.bearerTokenEnc) {
      const token = this.encryption.decrypt(config.bearerTokenEnc);
      client = new BedrockRuntimeClient({
        region,
        token: { token },
      });
    } else if (config.awsAccessKeyIdEnc && config.awsSecretKeyEnc) {
      const keyId = this.encryption.decrypt(config.awsAccessKeyIdEnc);
      const keyVal = this.encryption.decrypt(config.awsSecretKeyEnc);
      client = new BedrockRuntimeClient({
        region,
        credentials: { accessKeyId: keyId, secretAccessKey: keyVal },
      });
    } else {
      // IAM role — SDK resuelve credenciales del entorno
      client = new BedrockRuntimeClient({ region });
    }

    const cmd = new ConverseCommand({
      modelId,
      messages: [{ role: 'user', content: [{ text: 'ping' }] }],
      inferenceConfig: { maxTokens: 5 },
    });

    await client.send(cmd);
  }
}
