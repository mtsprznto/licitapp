import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Licitacion } from './entities/licitacion.entity';

export interface LicitacionesFilters {
  page?: number;
  limit?: number;
  search?: string;
  sector?: string;
  region?: string;
  estado?: string;
  monto_min?: number;
  monto_max?: number;
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

@Injectable()
export class LicitacionesService {
  constructor(
    @InjectRepository(Licitacion)
    private readonly repo: Repository<Licitacion>,
  ) {}

  async findAll(filters: LicitacionesFilters): Promise<PaginatedResult<Licitacion>> {
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(100, Math.max(1, filters.limit ?? 20));
    const offset = (page - 1) * limit;

    const qb = this.repo.createQueryBuilder('l');

    if (filters.search?.trim()) {
      qb.andWhere(
        '(l.titulo ILIKE :search OR l.descripcion ILIKE :search OR l.organismo_nombre ILIKE :search)',
        { search: `%${filters.search.trim()}%` },
      );
    }

    if (filters.sector?.trim()) {
      qb.andWhere('l.categoria ILIKE :sector', { sector: `%${filters.sector.trim()}%` });
    }

    if (filters.region?.trim()) {
      qb.andWhere('l.region ILIKE :region', { region: `%${filters.region.trim()}%` });
    }

    if (filters.estado?.trim()) {
      qb.andWhere('l.estado = :estado', { estado: filters.estado.trim() });
    }

    if (filters.monto_min !== undefined && filters.monto_min !== null) {
      qb.andWhere('l.monto_estimado >= :monto_min', { monto_min: filters.monto_min });
    }

    if (filters.monto_max !== undefined && filters.monto_max !== null) {
      qb.andWhere('l.monto_estimado <= :monto_max', { monto_max: filters.monto_max });
    }

    qb.orderBy('l.fecha_cierre', 'ASC').addOrderBy('l.created_at', 'DESC');
    qb.skip(offset).take(limit);

    const [data, total] = await qb.getManyAndCount();

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string): Promise<Licitacion> {
    const licitacion = await this.repo.findOne({ where: { id } });
    if (!licitacion) {
      throw new NotFoundException(`Licitación con id ${id} no encontrada`);
    }
    return licitacion;
  }

  async findRecomendadas(limit = 10): Promise<Licitacion[]> {
    return this.repo.find({
      where: { estado: 'vigente' },
      order: { fecha_cierre: 'ASC' },
      take: limit,
    });
  }
}
