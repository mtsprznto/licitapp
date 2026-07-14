---
name: scraper
description: ChileCompra API scraper for Licitapp — sync pipeline, cron, seed strategy, enrichment
compatibility: opencode
metadata:
  type: domain
  domain: backend
---

## Arquitectura

3-tier scraping pipeline:

1. **ChileCompra API fetch** — intenta obtener licitaciones reales
2. **Upsert** — `onConflict: ['mercadopublico_id']` para idempotencia
3. **Fallback** — 20 seeds realistas si API falla/timeout

## Estrategia de sincronización

- **Boot**: OnModuleInit auto-seed en dev (20 licitaciones)
- **Daytime**: cada 30min entre 8:00-20:00 (sync parcial)
- **Nightly**: sync completo (full sync)

```
*/30 8-20 * * *  → sync parcial
0  2 * * *       → sync completo
```

## Seed data

20 licitaciones con organismos chilenos reales:
- 14 vigentes, 4 cerradas, 2 adjudicadas
- Rubros: TI, construcción, salud, educación, consultoría
- Regiones: Metropolitana, Valparaíso, Biobío, etc.

## Endpoints

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | /v1/scraper/sync | Forzar sincronización |
| POST | /v1/scraper/enrich | Enriquecer datos |
| GET | /v1/scraper/status | Estado del scraper |

## Enriquecimiento

- POST /v1/scraper/enrich recibe body con { licitaciones: ids[] }
- Enriquece cada licitación con datos adicionales de la API
- Batch processing para eficiencia

## Módulo NestJS

- `ScraperModule` importa `TypeOrmModule.forFeature([Licitacion])`
- `ScraperService` con lógica de sync + cron + seed
- `ScraperController` con endpoints públicos
