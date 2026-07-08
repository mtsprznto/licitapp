import { Injectable } from '@nestjs/common';
import type { AiProvider, AnalysisRequest, AnalysisResult } from './ai-provider.interface';

/**
 * Stub — implementar cuando se quiera migrar a OpenAI directo.
 * Para switchear: cambiar useClass en AiModule a OpenAiProvider.
 */
@Injectable()
export class OpenAiProvider implements AiProvider {
  readonly nombre = 'openai-gpt4';

  analizar(_req: AnalysisRequest): Promise<AnalysisResult> {
    return Promise.reject(
      new Error('OpenAiProvider no implementado. Usar BedrockProvider.'),
    );
  }
}
