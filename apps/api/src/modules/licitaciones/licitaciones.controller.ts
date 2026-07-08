import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { LicitacionesService } from './licitaciones.service';
import { ScraperService } from '../scraper/scraper.service';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('licitaciones')
@Controller('licitaciones')
export class LicitacionesController {
  constructor(
    private readonly licitacionesService: LicitacionesService,
    private readonly scraperService: ScraperService,
  ) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Listar licitaciones con filtros y paginación' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'sector', required: false, type: String })
  @ApiQuery({ name: 'region', required: false, type: String })
  @ApiQuery({ name: 'estado', required: false, type: String })
  @ApiQuery({ name: 'monto_min', required: false, type: Number })
  @ApiQuery({ name: 'monto_max', required: false, type: Number })
  findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('sector') sector?: string,
    @Query('region') region?: string,
    @Query('estado') estado?: string,
    @Query('monto_min') monto_min?: string,
    @Query('monto_max') monto_max?: string,
  ) {
    return this.licitacionesService.findAll({
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
      search,
      sector,
      region,
      estado,
      monto_min: monto_min ? parseFloat(monto_min) : undefined,
      monto_max: monto_max ? parseFloat(monto_max) : undefined,
    });
  }

  @Public()
  @Get('recomendadas')
  @ApiOperation({ summary: 'Obtener licitaciones vigentes recomendadas' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findRecomendadas(@Query('limit') limit?: string) {
    return this.licitacionesService.findRecomendadas(
      limit ? parseInt(limit, 10) : 10,
    );
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Obtener licitación por ID con auto-enriquecimiento' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    const lic = await this.licitacionesService.findOne(id);

    // Auto-enriquecimiento: si la licitación no tiene organismo (datos incompletos),
    // disparar enriquecimiento en background sin bloquear la respuesta al usuario.
    // El usuario verá los datos completos en el siguiente GET (Ctrl+R o refetch).
    // Auto-enriquecimiento en background: si faltan datos, llamar a la API
    // de ChileCompra sin bloquear al usuario. Datos aparecen al refrescar (~2s).
    if (lic && !lic.organismo_nombre && lic.mercadopublico_id) {
      void this.scraperService.enrichLicitacion(lic.mercadopublico_id);
    }

    return lic;
  }
}
