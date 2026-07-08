import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { UserAiConfigService } from './user-ai-config.service';
import { UpsertAiConfigDto } from './dto/upsert-ai-config.dto';
import { AiConfigResponseDto } from './dto/ai-config-response.dto';
import type { JwtUser } from '../auth/strategies/jwt.strategy';

@ApiTags('ai')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('ai/config')
export class UserAiConfigController {
  constructor(private readonly userAiConfigService: UserAiConfigService) {}

  /**
   * GET /v1/ai/config
   * Retorna metadatos de la config del usuario (nunca las keys).
   */
  @Get()
  @ApiOperation({ summary: 'Obtener configuración de IA del usuario (sin keys)' })
  @ApiResponse({ status: 200, type: AiConfigResponseDto })
  @ApiResponse({ status: 404, description: 'Sin configuración' })
  async getConfig(
    @Req() req: Request & { user: JwtUser },
  ): Promise<{ data: AiConfigResponseDto }> {
    const config = await this.userAiConfigService.getConfig(req.user.userId);

    if (!config) {
      throw new NotFoundException('No hay configuración de IA para este usuario.');
    }

    return { data: this.userAiConfigService.toResponseDto(config) };
  }

  /**
   * PUT /v1/ai/config
   * Crea o actualiza la configuración. Encripta keys en DB.
   */
  @Put()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Crear o actualizar configuración de IA (keys se encriptan)' })
  @ApiResponse({ status: 200, type: AiConfigResponseDto })
  async upsertConfig(
    @Body() dto: UpsertAiConfigDto,
    @Req() req: Request & { user: JwtUser },
  ): Promise<{ data: AiConfigResponseDto }> {
    const result = await this.userAiConfigService.upsertConfig(req.user.userId, dto);
    return { data: result };
  }

  /**
   * POST /v1/ai/config/verify
   * Hace una llamada de prueba al proveedor configurado.
   * Si ok → isActive = true.
   */
  @Post('verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verificar conexión con el proveedor de IA configurado' })
  @ApiResponse({ status: 200, description: 'Resultado de la verificación' })
  async verifyConfig(
    @Req() req: Request & { user: JwtUser },
  ): Promise<{ data: { ok: boolean; error?: string } }> {
    const result = await this.userAiConfigService.verifyAndActivate(req.user.userId);
    return { data: result };
  }

  /**
   * DELETE /v1/ai/config
   * Elimina la configuración y todas las keys encriptadas del usuario.
   */
  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar configuración de IA del usuario' })
  @ApiResponse({ status: 204, description: 'Configuración eliminada' })
  async deleteConfig(
    @Req() req: Request & { user: JwtUser },
  ): Promise<void> {
    await this.userAiConfigService.deleteConfig(req.user.userId);
  }
}
