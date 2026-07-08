import { apiClient } from '@/lib/api-client';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AiConfigStatus {
  provider: 'bedrock' | 'openai' | 'anthropic';
  hasAwsKeys: boolean;
  hasOpenaiKey: boolean;
  isActive: boolean;
  awsRegion: string | null;
  bedrockModelId: string | null;
}

export interface UpsertAiConfigPayload {
  provider: string;
  awsAccessKeyId?: string;
  awsSecretKey?: string;
  awsRegion?: string;
  bedrockModelId?: string;
}

export interface VerifyAiConfigResult {
  ok: boolean;
  error?: string;
}

// ─── Service ──────────────────────────────────────────────────────────────────

export const aiConfigService = {
  async getConfig(): Promise<AiConfigStatus | null> {
    try {
      const { data } = await apiClient.get<AiConfigStatus>('/ai/config');
      return data;
    } catch {
      return null;
    }
  },

  async upsertConfig(payload: UpsertAiConfigPayload): Promise<AiConfigStatus> {
    // Strip empty strings so we never overwrite existing keys with blank values
    const clean = Object.fromEntries(
      Object.entries(payload).filter(([, v]) => v !== '' && v !== undefined),
    ) as UpsertAiConfigPayload;

    const { data } = await apiClient.put<AiConfigStatus>('/ai/config', clean);
    return data;
  },

  async verify(): Promise<VerifyAiConfigResult> {
    const { data } = await apiClient.post<VerifyAiConfigResult>('/ai/config/verify');
    return data;
  },

  async deleteConfig(): Promise<void> {
    await apiClient.delete('/ai/config');
  },
};
