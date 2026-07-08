import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PerfilProveedor } from './entities/perfil-proveedor.entity';
import { UpsertPerfilDto } from './dto/upsert-perfil.dto';
import { MatchingService, LicitacionConScore } from './matching.service';
import { Licitacion } from '../licitaciones/entities/licitacion.entity';

@Injectable()
export class ProveedoresService {
  constructor(
    @InjectRepository(PerfilProveedor)
    private readonly perfilRepo: Repository<PerfilProveedor>,
    @InjectRepository(Licitacion)
    private readonly licRepo: Repository<Licitacion>,
    private readonly matchingService: MatchingService,
  ) {}

  async getPerfil(userId: string): Promise<PerfilProveedor | null> {
    return this.perfilRepo.findOne({ where: { userId } });
  }

  async upsertPerfil(
    userId: string,
    dto: UpsertPerfilDto,
  ): Promise<PerfilProveedor> {
    const existing = await this.perfilRepo.findOne({ where: { userId } });

    if (existing) {
      const updated = this.perfilRepo.merge(existing, {
        rubros: dto.rubros ?? existing.rubros,
        regiones: dto.regiones ?? existing.regiones,
        palabrasClave: dto.palabrasClave ?? existing.palabrasClave,
        montoMin: dto.montoMin !== undefined ? dto.montoMin : existing.montoMin,
        montoMax: dto.montoMax !== undefined ? dto.montoMax : existing.montoMax,
        rutEmpresa: dto.rutEmpresa !== undefined ? dto.rutEmpresa : existing.rutEmpresa,
      });
      return this.perfilRepo.save(updated);
    }

    const nuevo = this.perfilRepo.create({
      userId,
      rubros: dto.rubros ?? [],
      regiones: dto.regiones ?? [],
      palabrasClave: dto.palabrasClave ?? [],
      montoMin: dto.montoMin ?? null,
      montoMax: dto.montoMax ?? null,
      rutEmpresa: dto.rutEmpresa ?? null,
      estadoHabilidad: null,
      habilidadUpdatedAt: null,
    });
    return this.perfilRepo.save(nuevo);
  }

  /**
   * Retorna licitaciones rankeadas por relevancia para el usuario.
   * Sin perfil → las más recientes vigentes ordenadas por fecha_cierre ASC.
   * Con perfil → rankeadas por score DESC, fecha_cierre ASC como desempate.
   */
  async getRadar(
    userId: string,
    limit = 20,
  ): Promise<Array<LicitacionConScore | (Licitacion & { score: null; razones: null })>> {
    const perfil = await this.perfilRepo.findOne({ where: { userId } });

    const vigentes = await this.licRepo.find({
      where: { estado: 'vigente' },
      order: { fecha_cierre: 'ASC' },
      // Pool amplio para que el ranking tenga datos suficientes
      take: Math.max(limit * 20, 500),
    });

    if (!perfil) {
      return vigentes.slice(0, limit).map((lic) => ({
        ...lic,
        score: null,
        razones: null,
      }));
    }

    return this.matchingService.rankear(perfil, vigentes, limit);
  }

  /**
   * Estadísticas del radar: total vigentes, cuántas tienen score >= 50, cuántas sin match.
   */
  async getRadarStats(userId: string): Promise<{
    totalVigentes: number;
    conMatch: number;
    sinMatch: number;
    tienePerfil: boolean;
  }> {
    const totalVigentes = await this.licRepo.count({ where: { estado: 'vigente' } });
    const perfil = await this.perfilRepo.findOne({ where: { userId } });

    if (!perfil) {
      return { totalVigentes, conMatch: 0, sinMatch: totalVigentes, tienePerfil: false };
    }

    const todasVigentes = await this.licRepo.find({ where: { estado: 'vigente' } });
    const scores = todasVigentes.map(
      (lic) => this.matchingService.calcularScore(perfil, lic).score,
    );
    const conMatch = scores.filter((s) => s >= 50).length;

    return {
      totalVigentes,
      conMatch,
      sinMatch: totalVigentes - conMatch,
      tienePerfil: true,
    };
  }
}
