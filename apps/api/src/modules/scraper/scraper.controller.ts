import { Controller, Get, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ScraperService } from './scraper.service';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('scraper')
@Controller('scraper')
export class ScraperController {
  constructor(private readonly scraperService: ScraperService) {}

  @Public()
  @Post('sync')
  @ApiOperation({ summary: 'Sincronización manual de licitaciones (activas + cerradas + adjudicadas)' })
  async sync(): Promise<{ synced: number; timestamp: string }> {
    const synced = await this.scraperService.syncLicitaciones();
    return { synced, timestamp: new Date().toISOString() };
  }

  @Public()
  @Post('enrich')
  @ApiOperation({ summary: 'Enriquecer licitaciones sin datos detallados (organismo, región, monto)' })
  @ApiQuery({ name: 'limite', required: false, type: Number, description: 'Máximo a enriquecer (default 200)' })
  async enrich(@Query('limite') limite?: string): Promise<{ enriched: number; timestamp: string }> {
    const enriched = await this.scraperService.enrichPendientes(
      limite ? parseInt(limite, 10) : 200,
    );
    return { enriched, timestamp: new Date().toISOString() };
  }

  @Public()
  @Get('status')
  @ApiOperation({ summary: 'Estado del scraper' })
  async status(): Promise<{
    lastSync: Date | null;
    totalLicitaciones: number;
    pendientesEnriquecimiento: number;
  }> {
    return this.scraperService.getStatus();
  }
}
