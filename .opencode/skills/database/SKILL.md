---
name: database
description: Database schema, migrations, seeds, and entity relationships for Licitapp
compatibility: opencode
metadata:
  type: architecture
  domain: backend
---

## Esquema general

### PostgreSQL 16 + pgvector

```
Postgres 16 con extensión pgvector para búsquedas semánticas
Redis 7 para caché + colas Bull
```

## Entidades implementadas

### users
| Columna | Tipo | Notas |
|---------|------|-------|
| id | uuid PK | UUID v4 |
| email | varchar(255) | @Index(), unique |
| password_hash | varchar(255) | bcrypt hash |
| name | varchar(255) | |
| user_type | varchar(50) | proveedor, comprador, admin, super_admin |
| refresh_token_hash | varchar(500) nullable | bcrypt hash del refresh token |
| verified_email | boolean | default false |
| is_active | boolean | default true |
| created_at | timestamptz | |
| updated_at | timestamptz | |

### licitaciones
| Columna | Tipo | Notas |
|---------|------|-------|
| id | uuid PK | UUID v4 |
| mercadopublico_id | varchar(100) | @Index(), unique, upsert key |
| titulo | varchar(500) | |
| descripcion | text nullable | |
| organismo_nombre | varchar(300) nullable | |
| organismo_rut | varchar(20) nullable | |
| fecha_publicacion | timestamptz nullable | |
| fecha_cierre | timestamptz nullable | @Index() compuesto con estado |
| estado | varchar(50) | vigente, cerrada, adjudicada, suspendida, anulada |
| tipo_proceso | varchar(100) nullable | |
| monto_estimado | decimal(15,2) nullable | string en JS |
| moneda | varchar(10) | default 'CLP' |
| region | varchar(100) nullable | @Index() |
| comuna | varchar(100) nullable | |
| categoria | varchar(100) nullable | @Index() |
| subcategoria | varchar(100) nullable | |
| bases_url | text nullable | |
|contacto_nombre | varchar(255) nullable | |
| contacto_email | varchar(255) nullable | |
| metadata | jsonb nullable | datos adicionales del scraping |
| created_at | timestamptz | |
| updated_at | timestamptz | |

### perfil_proveedor
| Columna | Tipo | Notas |
|---------|------|-------|
| id | uuid PK | UUID v4 |
| usuario_id | uuid | FK lógica (sin constraint) |
| rubros | jsonb | string[] |
| regiones | jsonb | string[] |
| palabras_clave | jsonb | string[] |
| monto_min | decimal(15,2) nullable | |
| monto_max | decimal(15,2) nullable | |
| rut_empresa | varchar(20) nullable | |
| nombre_empresa | varchar(255) nullable | |
| estado_habilidad | varchar(50) nullable | |
| created_at | timestamptz | |
| updated_at | timestamptz | |

### ai_analyses
| Columna | Tipo | Notas |
|---------|------|-------|
| id | uuid PK | UUID v4 |
| licitacion_id | uuid | FK lógica |
| usuario_id | uuid | FK lógica |
| tipo | varchar(50) | tipo de análisis |
| ai_provider | varchar(50) | bedrock, openai |
| contenido | jsonb | AnalysisResult |
| tokens_usados | int nullable | |
| modelo_utilizado | varchar(100) nullable | |
| created_at | timestamptz | |

### user_ai_config
| Columna | Tipo | Notas |
|---------|------|-------|
| id | uuid PK | UUID v4 |
| usuario_id | uuid | FK lógica, @Index() |
| provider | varchar(50) | bedrock, openai |
| aws_access_key_id_enc | text nullable | cifrado AES-256-GCM |
| aws_secret_access_key_enc | text nullable | cifrado AES-256-GCM |
| aws_region | varchar(50) nullable | default us-east-1 |
| bedrock_model_id | varchar(100) nullable | |
| auth_method | varchar(50) | bearer_token, access_key, iam_role |
| is_active | boolean | default true |
| created_at | timestamptz | |
| updated_at | timestamptz | |

### user_credentials
| Columna | Tipo | Notas |
|---------|------|-------|
| id | uuid PK | UUID v4 |
| usuario_id | uuid | FK lógica, @Index() compuesto |
| provider | varchar(50) | bedrock, openai |
| encrypted_payload | jsonb | payload cifrado |
| metadata | jsonb nullable | metadata no sensible |
| is_active | boolean | default true |
| created_at | timestamptz | |
| updated_at | timestamptz | |
| @Index({ columns: ['usuario_id', 'provider'], unique: true }) | | |

## DataSource CLI

- `src/database/data-source.ts` para comandos typeorm CLI
- No importa dotenv — usa process.env directamente
- Solo para migraciones (runtime connection via AppModule)

## Seeds

- `src/database/seeds/seed-users.ts` — 3 usuarios: super_admin, admin, proveedor
- Scraper auto-seed: 20 licitaciones en OnModuleInit (dev mode)

## Convenciones

- synchronize: true solo en development (app.module.ts)
- Sin foreign key constraints en BD — FKs son lógicas
- snake_case en nombres de tabla y columna
- timestamptz para todas las fechas
- uuid v4 para todas las primary keys
