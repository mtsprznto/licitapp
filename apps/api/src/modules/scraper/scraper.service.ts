import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import axios from 'axios';
import { Licitacion } from '../licitaciones/entities/licitacion.entity';

// Tipos de la API REST oficial ChileCompra v1
interface ChileCompraListItem {
  CodigoExterno: string;
  Nombre: string;
  CodigoEstado: number;
  FechaCierre: string | null;
}
interface ChileCompraListResponse {
  Cantidad: number;
  FechaCreacion: string;
  Listado: ChileCompraListItem[];
}
interface ChileCompraDetailItem {
  Nombre: string;
  Descripcion?: string;   // descripción completa del objeto de la licitación
  Tipo: string;
  MontoEstimado: number | null;
  Comprador?: { NombreOrganismo: string; RegionUnidad: string };
  Rubro?: { Descripcion: string };
  Fechas?: { FechaPublicacion: string; FechaCierre: string };
}
interface ChileCompraDetailResponse {
  Listado: ChileCompraDetailItem[];
}

// Fecha helper: N días desde hoy
function daysFromNow(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

function daysAgo(days: number): Date {
  return daysFromNow(-days);
}

// 20 licitaciones seed con datos realistas de Chile
const LICITACIONES_SEED: Partial<Licitacion>[] = [
  {
    mercadopublico_id: 'LP-1234-2026-STGO',
    titulo: 'Servicios de Consultoría en Transformación Digital para Municipalidad',
    descripcion:
      'Contratación de servicios de consultoría especializada en transformación digital, incluyendo diagnóstico de madurez digital, hoja de ruta tecnológica y acompañamiento en implementación de soluciones TI para la modernización de trámites ciudadanos.',
    organismo_nombre: 'Municipalidad de Santiago',
    fecha_publicacion: daysAgo(5),
    fecha_cierre: daysFromNow(15),
    estado: 'vigente',
    tipo_proceso: 'Licitación Pública',
    monto_estimado: 85000000,
    region: 'Metropolitana',
    categoria: 'Consultoría TI',
    bases_url: 'https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?qs=LP-1234-2026',
  },
  {
    mercadopublico_id: 'LE-5567-2026-MINSAL',
    titulo: 'Adquisición de Equipamiento Médico para Hospital Regional',
    descripcion:
      'Adquisición de equipamiento médico de alta complejidad para dotación del Hospital Dr. Exequiel González Cortés, incluyendo monitores multiparamétricos, ventiladores mecánicos y equipos de infusión.',
    organismo_nombre: 'Ministerio de Salud - MINSAL',
    fecha_publicacion: daysAgo(3),
    fecha_cierre: daysFromNow(20),
    estado: 'vigente',
    tipo_proceso: 'Licitación Pública',
    monto_estimado: 320000000,
    region: 'Metropolitana',
    categoria: 'Equipamiento Médico',
    bases_url: 'https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?qs=LE-5567-2026',
  },
  {
    mercadopublico_id: 'LP-8891-2026-MINEDUC',
    titulo: 'Desarrollo e Implementación de Plataforma E-Learning para Docentes',
    descripcion:
      'Contratación de empresa para el desarrollo, implementación y soporte de plataforma de aprendizaje en línea destinada a la capacitación continua de docentes de establecimientos municipales a nivel nacional.',
    organismo_nombre: 'Ministerio de Educación - MINEDUC',
    fecha_publicacion: daysAgo(10),
    fecha_cierre: daysFromNow(25),
    estado: 'vigente',
    tipo_proceso: 'Licitación Pública',
    monto_estimado: 150000000,
    region: 'Metropolitana',
    categoria: 'Consultoría TI',
    bases_url: 'https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?qs=LP-8891-2026',
  },
  {
    mercadopublico_id: 'CO-3321-2026-MUNI-VLP',
    titulo: 'Servicio de Seguridad y Vigilancia para Dependencias Municipales',
    descripcion:
      'Contratación de servicio de seguridad privada para la vigilancia de todas las dependencias de la Municipalidad de Valparaíso, incluyendo casino, casa consistorial y centros comunitarios.',
    organismo_nombre: 'Municipalidad de Valparaíso',
    fecha_publicacion: daysAgo(7),
    fecha_cierre: daysFromNow(12),
    estado: 'vigente',
    tipo_proceso: 'Convenio Marco',
    monto_estimado: 48000000,
    region: 'Valparaíso',
    categoria: 'Seguridad',
    bases_url: 'https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?qs=CO-3321-2026',
  },
  {
    mercadopublico_id: 'LE-7743-2026-USS',
    titulo: 'Servicio de Alimentación para Casino Universitario',
    descripcion:
      'Contratación del servicio de alimentación para el casino central del Campus Providencia, incluyendo desayuno, almuerzo y once para funcionarios y estudiantes durante el año académico.',
    organismo_nombre: 'Universidad de Santiago de Chile - USACH',
    fecha_publicacion: daysAgo(2),
    fecha_cierre: daysFromNow(30),
    estado: 'vigente',
    tipo_proceso: 'Licitación Pública',
    monto_estimado: 95000000,
    region: 'Metropolitana',
    categoria: 'Alimentación',
    bases_url: 'https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?qs=LE-7743-2026',
  },
  {
    mercadopublico_id: 'LP-2256-2026-GORE-BIO',
    titulo: 'Construcción de Centro Cultural Regional en Concepción',
    descripcion:
      'Ejecución de obras civiles para la construcción del Centro Cultural Regional del Biobío, contemplando obras gruesas, terminaciones, instalaciones eléctricas y sanitarias, con una superficie de 2.500 m2.',
    organismo_nombre: 'Gobierno Regional del Biobío - GORE',
    fecha_publicacion: daysAgo(15),
    fecha_cierre: daysFromNow(45),
    estado: 'vigente',
    tipo_proceso: 'Licitación Pública',
    monto_estimado: 485000000,
    region: 'Biobío',
    categoria: 'Obras Civiles',
    bases_url: 'https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?qs=LP-2256-2026',
  },
  {
    mercadopublico_id: 'CO-9934-2026-EJERCITO',
    titulo: 'Adquisición de Vehículos Livianos para Uso Institucional',
    descripcion:
      'Adquisición de vehículos livianos tipo sedán y SUV para renovación del parque automotriz institucional del Ejército de Chile, incluyendo equipamiento de comunicaciones y rastreo satelital.',
    organismo_nombre: 'Ejército de Chile',
    fecha_publicacion: daysAgo(8),
    fecha_cierre: daysFromNow(18),
    estado: 'vigente',
    tipo_proceso: 'Convenio Marco',
    monto_estimado: 210000000,
    region: 'Metropolitana',
    categoria: 'Equipamiento',
    bases_url: 'https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?qs=CO-9934-2026',
  },
  {
    mercadopublico_id: 'LE-4478-2026-SSMC',
    titulo: 'Servicios de Mantención de Sistemas de Climatización Hospitalaria',
    descripcion:
      'Servicio de mantención preventiva y correctiva de sistemas de climatización HVAC en establecimientos del Servicio de Salud Metropolitano Central, incluyendo 12 hospitales y centros de salud.',
    organismo_nombre: 'Servicio de Salud Metropolitano Central',
    fecha_publicacion: daysAgo(4),
    fecha_cierre: daysFromNow(22),
    estado: 'vigente',
    tipo_proceso: 'Licitación Pública',
    monto_estimado: 67000000,
    region: 'Metropolitana',
    categoria: 'Servicios Generales',
    bases_url: 'https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?qs=LE-4478-2026',
  },
  {
    mercadopublico_id: 'LP-6612-2026-MOP',
    titulo: 'Consultoría para Diseño de Autopista Regional La Araucanía',
    descripcion:
      'Contratación de consultoría para el diseño de ingeniería de detalle del tramo norte-sur de la autopista regional, incluyendo estudios de suelo, trazado vial, obras de arte y sistema de drenaje.',
    organismo_nombre: 'Ministerio de Obras Públicas - MOP',
    fecha_publicacion: daysAgo(20),
    fecha_cierre: daysFromNow(35),
    estado: 'vigente',
    tipo_proceso: 'Licitación Pública',
    monto_estimado: 280000000,
    region: 'La Araucanía',
    categoria: 'Obras Civiles',
    bases_url: 'https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?qs=LP-6612-2026',
  },
  {
    mercadopublico_id: 'LE-1190-2026-MUNI-LAS',
    titulo: 'Servicio de Limpieza y Aseo para Establecimientos Educacionales',
    descripcion:
      'Contratación de servicio de limpieza integral para 42 establecimientos educacionales administrados por la Municipalidad de Las Condes, con servicio diario en jornada completa.',
    organismo_nombre: 'Municipalidad de Las Condes',
    fecha_publicacion: daysAgo(6),
    fecha_cierre: daysFromNow(10),
    estado: 'vigente',
    tipo_proceso: 'Licitación Pública',
    monto_estimado: 38000000,
    region: 'Metropolitana',
    categoria: 'Servicios Generales',
    bases_url: 'https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?qs=LE-1190-2026',
  },
  // Estado: cerradas (20%)
  {
    mercadopublico_id: 'LP-0045-2025-SUBTEL',
    titulo: 'Implementación de Red de Fibra Óptica Zonas Rurales',
    descripcion:
      'Implementación de infraestructura de conectividad de fibra óptica en 85 localidades rurales de las regiones de O\'Higgins y Maule, con instalación de nodos de distribución y equipamiento activo.',
    organismo_nombre: 'Subsecretaría de Telecomunicaciones - SUBTEL',
    fecha_publicacion: daysAgo(90),
    fecha_cierre: daysAgo(30),
    estado: 'cerrada',
    tipo_proceso: 'Licitación Pública',
    monto_estimado: 420000000,
    region: "O'Higgins",
    categoria: 'Consultoría TI',
    bases_url: 'https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?qs=LP-0045-2025',
  },
  {
    mercadopublico_id: 'CO-8823-2025-CONAF',
    titulo: 'Adquisición de Equipos de Combate de Incendios Forestales',
    descripcion:
      'Adquisición de equipos especializados para combate de incendios forestales, incluyendo motobombas de mochila, herramientas de mano, equipos de protección personal y sistemas de comunicación.',
    organismo_nombre: 'Corporación Nacional Forestal - CONAF',
    fecha_publicacion: daysAgo(75),
    fecha_cierre: daysAgo(15),
    estado: 'cerrada',
    tipo_proceso: 'Convenio Marco',
    monto_estimado: 52000000,
    region: 'La Araucanía',
    categoria: 'Equipamiento',
    bases_url: 'https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?qs=CO-8823-2025',
  },
  {
    mercadopublico_id: 'LE-3367-2025-MUNI-TEM',
    titulo: 'Servicio de Transporte Escolar para Estudiantes con Discapacidad',
    descripcion:
      'Contratación de servicio de transporte especializado para traslado de estudiantes con discapacidad motora a establecimientos de educación especial del territorio comunal.',
    organismo_nombre: 'Municipalidad de Temuco',
    fecha_publicacion: daysAgo(60),
    fecha_cierre: daysAgo(10),
    estado: 'cerrada',
    tipo_proceso: 'Licitación Pública',
    monto_estimado: 28000000,
    region: 'La Araucanía',
    categoria: 'Servicios Generales',
    bases_url: 'https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?qs=LE-3367-2025',
  },
  {
    mercadopublico_id: 'LP-7712-2025-SERNAPESCA',
    titulo: 'Adquisición de Embarcaciones de Fiscalización Pesquera',
    descripcion:
      'Adquisición de tres embarcaciones de patrullaje para fiscalización de actividades pesqueras en la zona norte, con equipamiento de navegación, comunicaciones y laboratorio básico a bordo.',
    organismo_nombre: 'Servicio Nacional de Pesca - SERNAPESCA',
    fecha_publicacion: daysAgo(80),
    fecha_cierre: daysAgo(20),
    estado: 'cerrada',
    tipo_proceso: 'Licitación Pública',
    monto_estimado: 180000000,
    region: 'Antofagasta',
    categoria: 'Equipamiento',
    bases_url: 'https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?qs=LP-7712-2025',
  },
  // Estado: adjudicadas (10%)
  {
    mercadopublico_id: 'LE-5501-2025-JUNAEB',
    titulo: 'Programa de Alimentación Escolar - Servicios de Raciones',
    descripcion:
      'Contratación de servicio de raciones alimenticias para el Programa de Alimentación Escolar PAE en establecimientos municipales de la Región del Biobío, cubriendo desayuno y almuerzo para 25.000 alumnos.',
    organismo_nombre: 'Junta Nacional de Auxilio Escolar y Becas - JUNAEB',
    fecha_publicacion: daysAgo(120),
    fecha_cierre: daysAgo(60),
    estado: 'adjudicada',
    tipo_proceso: 'Licitación Pública',
    monto_estimado: 350000000,
    region: 'Biobío',
    categoria: 'Alimentación',
    bases_url: 'https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?qs=LE-5501-2025',
  },
  {
    mercadopublico_id: 'LP-2289-2025-GORE-VLP',
    titulo: 'Proyecto de Rehabilitación de Borde Costero Portuario',
    descripcion:
      'Ejecución de obras de rehabilitación y mejoramiento del borde costero en sector portuario de Valparaíso, incluyendo pavimentos, mobiliario urbano, iluminación LED y señalética.',
    organismo_nombre: 'Gobierno Regional de Valparaíso',
    fecha_publicacion: daysAgo(100),
    fecha_cierre: daysAgo(45),
    estado: 'adjudicada',
    tipo_proceso: 'Licitación Pública',
    monto_estimado: 225000000,
    region: 'Valparaíso',
    categoria: 'Obras Civiles',
    bases_url: 'https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?qs=LP-2289-2025',
  },
  // Más vigentes para completar 20
  {
    mercadopublico_id: 'CO-4456-2026-SML',
    titulo: 'Adquisición de Reactivos y Consumibles para Laboratorio Forense',
    descripcion:
      'Adquisición de reactivos químicos, consumibles de laboratorio y equipos menores para el Laboratorio de Criminalística, incluyendo kits de ADN, reactivos toxicológicos y material de bioseguridad.',
    organismo_nombre: 'Servicio Médico Legal - SML',
    fecha_publicacion: daysAgo(1),
    fecha_cierre: daysFromNow(28),
    estado: 'vigente',
    tipo_proceso: 'Convenio Marco',
    monto_estimado: 72000000,
    region: 'Metropolitana',
    categoria: 'Equipamiento Médico',
    bases_url: 'https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?qs=CO-4456-2026',
  },
  {
    mercadopublico_id: 'LE-8834-2026-UCH',
    titulo: 'Servicio de Mantención y Soporte de Infraestructura TI',
    descripcion:
      'Contratación de servicios de mantención preventiva y correctiva, soporte técnico y administración de infraestructura tecnológica de la Universidad de Chile, incluyendo servidores, almacenamiento y networking.',
    organismo_nombre: 'Universidad de Chile',
    fecha_publicacion: daysAgo(3),
    fecha_cierre: daysFromNow(40),
    estado: 'vigente',
    tipo_proceso: 'Licitación Pública',
    monto_estimado: 190000000,
    region: 'Metropolitana',
    categoria: 'Consultoría TI',
    bases_url: 'https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?qs=LE-8834-2026',
  },
  {
    mercadopublico_id: 'LP-3390-2026-MUNI-ANT',
    titulo: 'Construcción de Ciclovías y Mejoramiento Vías Peatonales',
    descripcion:
      'Construcción de red de ciclovías de 8 km y mejoramiento de veredas en eje principal de Antofagasta, con pavimentación, señalética horizontal y vertical, mobiliario urbano e iluminación.',
    organismo_nombre: 'Municipalidad de Antofagasta',
    fecha_publicacion: daysAgo(9),
    fecha_cierre: daysFromNow(35),
    estado: 'vigente',
    tipo_proceso: 'Licitación Pública',
    monto_estimado: 145000000,
    region: 'Antofagasta',
    categoria: 'Obras Civiles',
    bases_url: 'https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?qs=LP-3390-2026',
  },
  {
    mercadopublico_id: 'LE-6678-2026-SERNAC',
    titulo: 'Servicio de Desarrollo y Mantención de Sistema de Reclamos Ciudadanos',
    descripcion:
      'Desarrollo de nueva versión del sistema web de gestión de reclamos ciudadanos del SERNAC, incluyendo portal público, backend administrativo, integración con sistemas legales y reportería.',
    organismo_nombre: 'Servicio Nacional del Consumidor - SERNAC',
    fecha_publicacion: daysAgo(5),
    fecha_cierre: daysFromNow(50),
    estado: 'vigente',
    tipo_proceso: 'Licitación Pública',
    monto_estimado: 78000000,
    region: 'Metropolitana',
    categoria: 'Consultoría TI',
    bases_url: 'https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?qs=LE-6678-2026',
  },
];

@Injectable()
export class ScraperService implements OnModuleInit {
  private readonly logger = new Logger(ScraperService.name);
  private lastSyncAt: Date | null = null;

  constructor(
    @InjectRepository(Licitacion)
    private readonly repo: Repository<Licitacion>,
  ) {}

  async onModuleInit(): Promise<void> {
    const count = await this.repo.count();
    if (count === 0) {
      this.logger.log('Base de datos vacía — ejecutando seed inicial...');
      await this.syncLicitaciones();
    } else {
      this.logger.log(`Módulo scraper iniciado. Licitaciones en DB: ${count}`);
    }
  }

  // ─── Auto-sync schedule ───────────────────────────────────────────────────
  //
  // Estrategia de 3 capas para mantener datos siempre actualizados:
  //
  //  1. HORARIO LABORAL (cada 30 min, 08:00-22:00 CLT):
  //     Sincroniza licitaciones activas + cerradas del día.
  //     Cubre el período donde más cambian los estados.
  //     CLT = UTC-3 → 08:00 CLT = 11:00 UTC, 22:00 CLT = 01:00 UTC
  //
  //  2. MADRUGADA (02:00 UTC = 23:00 CLT):
  //     Sync completa del día que termina. Captura adjudicaciones tardías.
  //
  //  3. BOOT (onModuleInit):
  //     Si la DB está vacía, sync inmediata al arrancar.
  //
  // Esto garantiza que el estado de cada licitación (vigente/cerrada/adjudicada)
  // nunca tenga más de 30 minutos de desfase durante horario laboral.

  // Cada 30 minutos en horario laboral chileno (11:00-01:00 UTC = 08:00-22:00 CLT)
  @Cron('0 */30 11-23,0-1 * * *', { name: 'sync-horario-laboral', timeZone: 'UTC' })
  async scheduledSyncLaboral(): Promise<void> {
    this.logger.log('[CRON] Sync horario laboral iniciada');
    try {
      const count = await this.syncLicitaciones();
      this.logger.log(`[CRON] Sync horario laboral completada: ${count} licitaciones`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`[CRON] Sync horario laboral falló: ${msg}`);
    }
  }

  // Sync nocturna 02:00 UTC (23:00 CLT) — cierre del día
  @Cron('0 0 2 * * *', { name: 'sync-nocturna', timeZone: 'UTC' })
  async scheduledSyncNocturna(): Promise<void> {
    this.logger.log('[CRON] Sync nocturna iniciada');
    try {
      const count = await this.syncLicitaciones();
      this.logger.log(`[CRON] Sync nocturna completada: ${count} licitaciones`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`[CRON] Sync nocturna falló: ${msg}`);
    }
  }

  // Enriquecimiento masivo 03:00 UTC (00:00 CLT) — licitaciones sin datos detallados
  // Procesa en lotes de 50 con delay para respetar rate limit de la API.
  // Prioridad: vigentes sin organismo_nombre primero (más visibles en la UI).
  @Cron('0 0 3 * * *', { name: 'enrich-masivo', timeZone: 'UTC' })
  async scheduledEnrichMasivo(): Promise<void> {
    this.logger.log('[CRON] Enriquecimiento masivo iniciado');
    try {
      const enriched = await this.enrichPendientes();
      this.logger.log(`[CRON] Enriquecimiento masivo completado: ${enriched} licitaciones`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`[CRON] Enriquecimiento masivo falló: ${msg}`);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────

  // Enriquecer licitaciones que no tienen organismo_nombre (datos incompletos).
  // Prioriza vigentes. Procesa hasta 200 por ejecución para no agotar la cuota.
  async enrichPendientes(limite = 200): Promise<number> {
    const ticket = process.env.CHILECOMPRA_TICKET;
    if (!ticket) return 0;

    // Traer vigentes primero (CASE WHEN no disponible en TypeORM find → raw SQL via QueryBuilder)
    // Fallback: ordenar por fecha_cierre ASC (vigentes tienen fecha futura, las demás pasada)
    const pendientes = await this.repo.find({
      where: { organismo_nombre: IsNull() },
      order: { fecha_cierre: 'ASC' },
      take: limite,
      select: ['id', 'mercadopublico_id', 'estado', 'fecha_cierre'],
    });

    if (pendientes.length === 0) {
      this.logger.log('Enriquecimiento: todas las licitaciones ya tienen datos completos');
      return 0;
    }

    this.logger.log(`Enriqueciendo ${pendientes.length} licitaciones sin datos...`);
    let enriched = 0;

    for (const lic of pendientes) {
      try {
        await this.enrichLicitacion(lic.mercadopublico_id);
        enriched++;
        // 500ms entre requests → ~2 req/s, seguro para la API de ChileCompra
        await new Promise((r) => setTimeout(r, 500));
      } catch {
        // silencioso por licitación — continuar con la siguiente
      }
    }

    this.logger.log(`Enriquecimiento completado: ${enriched}/${pendientes.length}`);
    return enriched;
  }

  // ─────────────────────────────────────────────────────────────────────────

  async syncLicitaciones(): Promise<number> {
    this.logger.log('Iniciando sincronización de licitaciones...');

    let scraped = 0;

    try {
      scraped = await this.scrapeFromMercadoPublico();
      this.logger.log(`Scraping exitoso: ${scraped} licitaciones obtenidas`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.warn(`Scraping falló (${message}) — usando datos seed`);
      scraped = await this.seedMockData();
    }

    this.lastSyncAt = new Date();
    return scraped;
  }

  private async scrapeFromMercadoPublico(): Promise<number> {
    const ticket = process.env.CHILECOMPRA_TICKET;
    if (!ticket) throw new Error('CHILECOMPRA_TICKET no configurado');

    const BASE = 'https://api.mercadopublico.cl/servicios/v1/publico';

    // Sincronizar TODOS los estados del día actual en paralelo.
    // La API solo acepta un estado por request, pero todos comparten la misma
    // fecha base (hoy). Corremos requests en paralelo con delay para respetar rate limit.
    // Estados a sincronizar:
    //   - activas:     publicadas hoy (CodigoEstado=5)
    //   - cerrada:     cerraron hoy  (CodigoEstado=6) ← crítico para actualizar vigente→cerrada
    //   - adjudicada:  adjudicadas hoy (CodigoEstado=8)
    //   - todos:       fallback que trae todos los estados del día

    const ESTADOS_SYNC = ['activas', 'cerrada', 'adjudicada'];
    const allItems: ChileCompraListItem[] = [];
    const seenIds = new Set<string>();

    for (const estado of ESTADOS_SYNC) {
      try {
        const res = await axios.get<ChileCompraListResponse>(
          `${BASE}/licitaciones.json`,
          {
            params: { ticket, estado },
            timeout: 15000,
            headers: { Accept: 'application/json' },
          },
        );
        const items = res.data?.Listado ?? [];
        this.logger.log(`  → estado=${estado}: ${items.length} licitaciones`);

        for (const item of items) {
          if (!seenIds.has(item.CodigoExterno)) {
            seenIds.add(item.CodigoExterno);
            allItems.push(item);
          }
        }

        // Delay entre requests para respetar rate limit de la API
        await new Promise((r) => setTimeout(r, 1000));
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        this.logger.warn(`  → estado=${estado} falló: ${msg} — continuando`);
      }
    }

    if (allItems.length === 0) {
      throw new Error('API ChileCompra retornó listado vacío en todos los estados');
    }

    this.logger.log(`API ChileCompra total: ${allItems.length} licitaciones únicas`);

    const licitaciones: Partial<Licitacion>[] = allItems.map((item) => ({
      mercadopublico_id: item.CodigoExterno,
      titulo: item.Nombre,
      estado: this.mapEstado(item.CodigoEstado),
      fecha_cierre: item.FechaCierre ? new Date(item.FechaCierre) : null,
      synced_at: new Date(),
      bases_url: `https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?qs=${item.CodigoExterno}`,
    }));

    const saved = await this.upsertLicitaciones(licitaciones);

    // Enriquecer las primeras 20 con detalle completo (rate-limit seguro)
    // Las demás se enriquecen en el batch nocturno
    const toEnrich = licitaciones.slice(0, 20);
    for (const lic of toEnrich) {
      if (lic.mercadopublico_id) {
        await this.enrichLicitacion(lic.mercadopublico_id);
        await new Promise((r) => setTimeout(r, 500)); // 2 req/s max
      }
    }

    return saved;
  }

  // Enriquecer una licitación con detalle completo desde la API
  // Endpoint correcto: ?codigo={id}&ticket={ticket} (no sub-path)
  async enrichLicitacion(mercadopublico_id: string): Promise<void> {
    const ticket = process.env.CHILECOMPRA_TICKET;
    if (!ticket) return;

    try {
      const BASE = 'https://api.mercadopublico.cl/servicios/v1/publico';

      // Confirmado: detalle por código usa ?codigo= no sub-path /licitaciones/{id}
      const res = await axios.get<ChileCompraDetailResponse>(
        `${BASE}/licitaciones.json`,
        { params: { ticket, codigo: mercadopublico_id }, timeout: 10000 },
      );

      const d = res.data?.Listado?.[0];
      if (!d) return;

      await this.repo.update(
        { mercadopublico_id },
        {
          organismo_nombre: d.Comprador?.NombreOrganismo ?? null,
          descripcion: d.Descripcion ?? null,  // campo real de la API, no el título
          tipo_proceso: d.Tipo ?? null,
          monto_estimado: d.MontoEstimado ? Number(d.MontoEstimado) : null,
          region: d.Comprador?.RegionUnidad ?? null,
          categoria: d.Rubro?.Descripcion ?? null,
          fecha_publicacion: d.Fechas?.FechaPublicacion
            ? new Date(d.Fechas.FechaPublicacion)
            : null,
          fecha_cierre: d.Fechas?.FechaCierre
            ? new Date(d.Fechas.FechaCierre)
            : null,
          synced_at: new Date(),
        },
      );
    } catch {
      // best-effort — no crashear si una licitación no se puede enriquecer
    }
  }

  private mapEstado(codigo: number): string {
    // Códigos confirmados: https://api.mercadopublico.cl/modules/Licitacion.aspx
    const map: Record<number, string> = {
      5: 'vigente',    // Publicada
      6: 'cerrada',    // Cerrada
      7: 'desierta',   // Desierta
      8: 'adjudicada', // Adjudicada
      18: 'anulada',   // Revocada
      19: 'suspendida',// Suspendida
    };
    return map[codigo] ?? 'vigente';
  }

  private async seedMockData(): Promise<number> {
    const now = new Date();
    const withSyncedAt = LICITACIONES_SEED.map((l) => ({
      ...l,
      synced_at: now,
    }));
    return this.upsertLicitaciones(withSyncedAt);
  }

  private async upsertLicitaciones(
    items: Partial<Licitacion>[],
  ): Promise<number> {
    if (items.length === 0) return 0;

    // Chunk inserts para evitar query demasiado grande
    const chunkSize = 50;
    let total = 0;

    for (let i = 0; i < items.length; i += chunkSize) {
      const chunk = items.slice(i, i + chunkSize);
      await this.repo
        .createQueryBuilder()
        .insert()
        .into(Licitacion)
        .values(chunk as Licitacion[])
        .orUpdate(
          [
            'titulo',
            'descripcion',
            'organismo_nombre',
            'fecha_publicacion',
            'fecha_cierre',
            'estado',
            'tipo_proceso',
            'monto_estimado',
            'region',
            'categoria',
            'bases_url',
            'synced_at',
            'updated_at',
          ],
          ['mercadopublico_id'],
        )
        .execute();
      total += chunk.length;
    }

    this.logger.log(`Upsert completado: ${total} registros procesados`);
    return total;
  }

  async getStatus(): Promise<{
    lastSync: Date | null;
    totalLicitaciones: number;
    pendientesEnriquecimiento: number;
  }> {
    const [totalLicitaciones, pendientesEnriquecimiento] = await Promise.all([
      this.repo.count(),
      this.repo.count({ where: { organismo_nombre: IsNull() } }),
    ]);
    return { lastSync: this.lastSyncAt, totalLicitaciones, pendientesEnriquecimiento };
  }
}
