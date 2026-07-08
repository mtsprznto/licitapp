import {
  Body,
  Controller,
  Get,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { Request } from 'express';
import { ProveedoresService } from './proveedores.service';
import { UpsertPerfilDto } from './dto/upsert-perfil.dto';
import { JwtUser } from '../auth/strategies/jwt.strategy';

interface AuthenticatedRequest extends Request {
  user: JwtUser;
}

@ApiTags('proveedores')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('proveedores')
export class ProveedoresController {
  constructor(private readonly proveedoresService: ProveedoresService) {}

  @Get('perfil')
  @ApiOperation({ summary: 'Obtener perfil del proveedor autenticado' })
  getPerfil(@Req() req: AuthenticatedRequest) {
    return this.proveedoresService.getPerfil(req.user.userId);
  }

  @Put('perfil')
  @ApiOperation({ summary: 'Crear o actualizar perfil del proveedor (upsert)' })
  upsertPerfil(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpsertPerfilDto,
  ) {
    return this.proveedoresService.upsertPerfil(req.user.userId, dto);
  }

  @Get('radar')
  @ApiOperation({
    summary: 'Licitaciones vigentes rankeadas por relevancia para el proveedor',
  })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  getRadar(
    @Req() req: AuthenticatedRequest,
    @Query('limit') limit?: string,
  ) {
    return this.proveedoresService.getRadar(
      req.user.userId,
      limit ? parseInt(limit, 10) : 20,
    );
  }

  @Get('radar/stats')
  @ApiOperation({
    summary: 'Estadísticas del radar: total vigentes, con match, sin match',
  })
  getRadarStats(@Req() req: AuthenticatedRequest) {
    return this.proveedoresService.getRadarStats(req.user.userId);
  }
}
