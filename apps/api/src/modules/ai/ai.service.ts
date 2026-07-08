import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TextractClient, DetectDocumentTextCommand } from '@aws-sdk/client-textract';
import type { AiProvider, AnalysisResult } from './providers/ai-provider.interface';
import { AiAnalysis } from './entities/ai-analysis.entity';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const pdfParse = require('pdf-parse') as (
  buffer: Buffer,
) => Promise<{ text: string; numpages: number }>;

const MIN_TEXT_LENGTH = 50;

interface AnalyzeContext {
  licitacionId?: string;
  tipo?: string;
  organismo?: string;
  usuarioId: string;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    @Inject('AI_PROVIDER') private readonly provider: AiProvider,
    @InjectRepository(AiAnalysis)
    private readonly repo: Repository<AiAnalysis>,
    private readonly config: ConfigService,
  ) {}

  /**
   * Extrae texto de un PDF.
   * 1. Intenta pdf-parse (texto nativo, gratis).
   * 2. Si extrae poco texto (<50 chars), usa AWS Textract como fallback (OCR).
   */
  async extractTextFromPdf(buffer: Buffer): Promise<string> {
    // Intento 1: texto nativo (gratis, instantáneo)
    try {
      const parsed = await pdfParse(buffer);
      const text = parsed.text?.trim() ?? '';
      if (text.length >= MIN_TEXT_LENGTH) {
        this.logger.log(`pdf-parse: ${text.length} chars extraídos`);
        return text;
      }
      this.logger.warn(`pdf-parse extrajo solo ${text.length} chars — usando Textract`);
    } catch (err) {
      this.logger.warn(`pdf-parse falló: ${err instanceof Error ? err.message : err} — usando Textract`);
    }

    // Intento 2: AWS Textract (OCR, $0.0015/página)
    return this.extractWithTextract(buffer);
  }

  private async extractWithTextract(buffer: Buffer): Promise<string> {
    const region = this.config.get<string>('AWS_REGION', 'us-east-1');
    const client = new TextractClient({ region });

    const cmd = new DetectDocumentTextCommand({
      Document: { Bytes: buffer },
    });

    const res = await client.send(cmd);
    const text = (res.Blocks ?? [])
      .filter((b) => b.BlockType === 'LINE' && b.Text)
      .map((b) => b.Text!)
      .join('\n');

    this.logger.log(`Textract: ${text.length} chars extraídos`);
    return text;
  }

  /**
   * Analiza el texto de una licitación y guarda el resultado.
   * El provider resuelve las credenciales del usuario internamente.
   */
  async analyzeLicitacion(
    texto: string,
    ctx: AnalyzeContext,
  ): Promise<AnalysisResult> {
    this.logger.log(
      `Iniciando análisis AI [provider=${this.provider.nombre}] ` +
        `[licitacion=${ctx.licitacionId ?? 'sin_id'}] ` +
        `[usuario=${ctx.usuarioId}]`,
    );

    // usuarioId se pasa al provider para que resuelva credenciales por usuario
    const result = await this.provider.analizar({
      texto,
      licitacionId: ctx.licitacionId,
      tipo: ctx.tipo,
      organismo: ctx.organismo,
      usuarioId: ctx.usuarioId,
    });

    const analysis = this.repo.create({
      licitacionId: ctx.licitacionId ?? null,
      usuarioId: ctx.usuarioId,
      tipo: 'extraccion_bases',
      aiProvider: this.provider.nombre,
      contenido: result,
      tokensUsados: result.tokensUsados ?? null,
    });
    await this.repo.save(analysis);

    this.logger.log(
      `Análisis guardado [id=${analysis.id}] [tokens=${result.tokensUsados ?? 0}]`,
    );

    return result;
  }

  /**
   * Recupera el análisis más reciente de una licitación para un usuario.
   */
  async getAnalysis(
    licitacionId: string,
    usuarioId: string,
  ): Promise<AiAnalysis | null> {
    return this.repo.findOne({
      where: { licitacionId, usuarioId },
      order: { createdAt: 'DESC' },
    });
  }
}
