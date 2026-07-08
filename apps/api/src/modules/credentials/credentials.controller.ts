import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { CredentialsService } from './credentials.service';
import {
  CredentialStatusDto,
  SUPPORTED_PROVIDERS,
  UpsertCredentialDto,
} from './dto/upsert-credential.dto';
import type { JwtUser } from '../auth/strategies/jwt.strategy';

@ApiTags('credentials')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('credentials')
export class CredentialsController {
  constructor(private readonly svc: CredentialsService) {}

  /**
   * GET /v1/credentials
   * Lista qué proveedores tiene configurados el usuario (sin datos sensibles).
   */
  @Get()
  @ApiOperation({ summary: 'Ver estado de credenciales de IA del usuario' })
  @ApiResponse({
    status: 200,
    description: 'Lista de proveedores con estado de configuración',
    type: [CredentialStatusDto],
  })
  getStatus(
    @Req() req: Request & { user: JwtUser },
  ): Promise<CredentialStatusDto[]> {
    return this.svc.getStatus(req.user.userId);
  }

  /**
   * PUT /v1/credentials/:provider
   * Guarda o reemplaza las credenciales de un proveedor.
   * El payload se cifra antes de persistir — nunca se almacena en texto plano.
   */
  @Put(':provider')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Guardar/actualizar credenciales de un proveedor de IA',
    description:
      'Las credenciales se cifran con AES-256-GCM antes de almacenarse. ' +
      'La clave de cifrado vive solo en el servidor. ' +
      'El texto plano nunca se persiste ni se loggea.',
  })
  @ApiParam({ name: 'provider', enum: SUPPORTED_PROVIDERS })
  @ApiResponse({ status: 204, description: 'Credencial guardada' })
  @ApiResponse({ status: 400, description: 'Provider no soportado o payload inválido' })
  async upsert(
    @Param('provider') provider: string,
    @Body() dto: UpsertCredentialDto,
    @Req() req: Request & { user: JwtUser },
  ): Promise<void> {
    // Forzar que el param coincida con el body (defensa en profundidad)
    dto.provider = provider as UpsertCredentialDto['provider'];
    await this.svc.upsert(req.user.userId, dto);
  }

  /**
   * DELETE /v1/credentials/:provider
   * Elimina las credenciales de un proveedor.
   */
  @Delete(':provider')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar credenciales de un proveedor de IA' })
  @ApiParam({ name: 'provider', enum: SUPPORTED_PROVIDERS })
  @ApiResponse({ status: 204, description: 'Credencial eliminada' })
  async remove(
    @Param('provider') provider: string,
    @Req() req: Request & { user: JwtUser },
  ): Promise<void> {
    await this.svc.remove(
      req.user.userId,
      provider as UpsertCredentialDto['provider'],
    );
  }
}
