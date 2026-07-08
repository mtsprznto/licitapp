import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LicitacionesController } from './licitaciones.controller';
import { LicitacionesService } from './licitaciones.service';
import { Licitacion } from './entities/licitacion.entity';
import { ScraperModule } from '../scraper/scraper.module';

@Module({
  imports: [TypeOrmModule.forFeature([Licitacion]), ScraperModule],
  controllers: [LicitacionesController],
  providers: [LicitacionesService],
  exports: [LicitacionesService, TypeOrmModule],
})
export class LicitacionesModule {}
