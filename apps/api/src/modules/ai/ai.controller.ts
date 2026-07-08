import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Logger,
  Param,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import type { Multer } from 'multer';
import { AiService } from './ai.service';
import { AnalyzeTextDto } from './dto/analyze-text.dto';
import type { JwtUser } from '../auth/strategies/jwt.strategy';
import type { AnalysisResult } from './providers/ai-provider.interface';
import type { AiAnalysis } from './entities/ai-analysis.entity';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_MIME_TYPES = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];

@ApiTags('ai')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('ai')
export class AiController {
  private readonly logger = new Logger(AiController.name);

  constructor(private readonly aiService: AiService) {}

  /**
   * POST /v1/ai/analyze
   * Sube un PDF, extrae texto y retorna análisis estructurado.
   */
  @Post('analyze')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_FILE_SIZE_BYTES },
      fileFilter: (_req, file, cb) => {
        if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new BadRequestException('Solo se aceptan archivos PDF o DOCX'), false);
        }
      },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Analizar PDF de bases de licitación' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        licitacion_id: { type: 'string', format: 'uuid' },
        tipo: { type: 'string', example: 'LP' },
        organismo: { type: 'string', example: 'Municipalidad de Santiago' },
      },
      required: ['file'],
    },
  })
  @ApiResponse({ status: 200, description: 'Análisis completado' })
  @ApiResponse({ status: 400, description: 'Archivo inválido o sin texto extraíble' })
  async analyzeFile(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Req() req: Request & { user: JwtUser },
    @Body('licitacion_id') licitacionId?: string,
    @Body('tipo') tipo?: string,
    @Body('organismo') organismo?: string,
  ): Promise<{ data: AnalysisResult }> {
    if (!file) {
      throw new BadRequestException('Se requiere un archivo PDF');
    }

    const texto = await this.aiService.extractTextFromPdf(file.buffer);

    this.logger.log(`PDF extraído: ${texto.trim().length} chars, ${file.originalname}`);

    if (texto.trim().length < 20) {
      throw new BadRequestException(
        'No se pudo extraer texto del PDF. Asegúrate de que el archivo contiene texto nativo (no escaneado).',
      );
    }

    const result = await this.aiService.analyzeLicitacion(texto, {
      licitacionId,
      tipo,
      organismo,
      usuarioId: req.user.userId,
    });

    return { data: result };
  }

  /**
   * POST /v1/ai/analyze-text
   * Analiza texto directamente sin subir archivo (fallback).
   */
  @Post('analyze-text')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Analizar texto de bases de licitación (sin PDF)' })
  @ApiResponse({ status: 200, description: 'Análisis completado' })
  async analyzeText(
    @Body() dto: AnalyzeTextDto,
    @Req() req: Request & { user: JwtUser },
  ): Promise<{ data: AnalysisResult }> {
    const result = await this.aiService.analyzeLicitacion(dto.texto, {
      licitacionId: dto.licitacion_id,
      tipo: dto.tipo,
      organismo: dto.organismo,
      usuarioId: req.user.userId,
    });

    return { data: result };
  }

  /**
   * GET /v1/ai/analyses/:licitacionId
   * Recupera el análisis más reciente de una licitación.
   */
  @Get('analyses/:licitacionId')
  @ApiOperation({ summary: 'Obtener análisis guardado de una licitación' })
  @ApiParam({ name: 'licitacionId', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Análisis encontrado' })
  @ApiResponse({ status: 404, description: 'No existe análisis previo' })
  async getAnalysis(
    @Param('licitacionId') licitacionId: string,
    @Req() req: Request & { user: JwtUser },
  ): Promise<{ data: AiAnalysis | null }> {
    const analysis = await this.aiService.getAnalysis(
      licitacionId,
      req.user.userId,
    );
    return { data: analysis };
  }
}

// Re-exportar tipo para que Multer sea accesible sin conflicto de módulos
export type { Multer };
