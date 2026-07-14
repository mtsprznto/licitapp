---
name: system-map
description: Complete system architecture map — frontend, backend, external services, data flow boundaries
---

# System Architecture Map

## Visión General

```
┌────────────────────────────────────────────────────────────────────┐
│                        USUARIO (Browser)                          │
│  ┌──────────────────────────────────────────────────────────┐     │
│  │              Next.js 16 App (Vercel)                     │     │
│  │  ┌─────────┐ ┌──────────┐ ┌──────────┐ ┌───────────┐   │     │
│  │  │ Landing │ │ Auth     │ │Dashboard │ │ Perfil    │   │     │
│  │  │ Page    │ │ Pages    │ │ Pages    │ │ Pages     │   │     │
│  │  └─────────┘ └──────────┘ └──────────┘ └───────────┘   │     │
│  │         │            │            │            │        │     │
│  │         └────────────┴────────────┴────────────┘        │     │
│  │                        │                                │     │
│  │              ┌─────────▼──────────┐                     │     │
│  │              │   TanStack Query   │                     │     │
│  │              │   Zustand (Auth)   │                     │     │
│  │              └─────────┬──────────┘                     │     │
│  │                        │                                │     │
│  │              ┌─────────▼──────────┐                     │     │
│  │              │  Axios apiClient   │                     │     │
│  │              │  withCredentials   │                     │     │
│  │              └─────────┬──────────┘                     │     │
│  └────────────────────────┼───────────────────────────────┘     │
└───────────────────────────┼───────────────────────────────────┘
                            │ HTTP (CORS)
                            ▼
┌────────────────────────────────────────────────────────────────────┐
│                    NestJS 11 API (AWS EC2)                        │
│                                                                    │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐    │
│  │ Auth     │ │ Users    │ │Licitacion│ │ Proveedores      │    │
│  │ Module   │ │ Module   │ │ Module   │ │ Module + Radar   │    │
│  └──────────┘ └──────────┘ └──────────┘ └──────────────────┘    │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐    │
│  │ Scraper  │ │ AI       │ │Credential│ │ Search/Payment/  │    │
│  │ Module   │ │ Module   │ │ Module   │ │ Alertas (stubs)  │    │
│  └──────────┘ └──────────┘ └──────────┘ └──────────────────┘    │
│       │            │            │                                │
│       └────────────┴────────────┴────────────────────            │
│                        │                                          │
│              ┌─────────▼──────────┐                               │
│              │  TypeORM + pgvector│                               │
│              └─────────┬──────────┘                               │
│                        │                                          │
│              ┌─────────▼──────────┐                               │
│              │  Bull Queue (Redis)│                               │
│              └────────────────────┘                               │
└────────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌────────────────────────────────────────────────────────────────────┐
│                    SERVICIOS EXTERNOS                               │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────────┐  │
│  │ PostgreSQL 16│  │  Redis 7     │  │  Mercado Público       │  │
│  │ + pgvector   │  │  Cache/Queue │  │  (ChileCompra API)     │  │
│  └──────────────┘  └──────────────┘  └────────────────────────┘  │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────────┐  │
│  │ AWS Bedrock  │  │AWS Textract  │  │  Transbank WebPay      │  │
│  │ Claude Haiku │  │ (OCR fallback)│ │  (pagos, stub)         │  │
│  └──────────────┘  └──────────────┘  └────────────────────────┘  │
└────────────────────────────────────────────────────────────────────┘
```

## Capas del Sistema

### 1. Capa de Presentación (Frontend — Next.js 16)

```
apps/web/src/
├── app/                    ← App Router (8 rutas)
│   ├── layout.tsx          ← RootLayout: fonts, metadata, Providers wrapper
│   ├── providers.tsx       ← QueryClientProvider + SessionGuard
│   ├── page.tsx            ← Landing (server)
│   ├── (auth)/             ← login, register
│   └── (dashboard)/        ← dashboard layout + 5 páginas
├── components/             ← UI components (auth, features, layouts)
├── hooks/                  ← TanStack Query hooks (useLicitaciones, useRadar, useAuth, useRegister)
├── lib/                    ← api-client (axios), format utils
├── services/               ← Service objects for API calls
├── store/                  ← Zustand auth store
└── types/                  ← Local types (shared types en @licitapp/shared)
```

**Patrón clave**: Server Components por defecto, Client Components solo para interactividad.

### 2. Capa de API (Backend — NestJS 11)

```
apps/api/src/
├── main.ts                 ← Bootstrap: NestFactory, middleware, pipes, filters, Swagger
├── app.module.ts           ← Root module: imports global config, TypeORM, Bull, Cache, Throttler, Schedule, 10 feature modules
├── common/                 ← Cross-cutting
│   ├── decorators/         ← @Public(), @Roles()
│   ├── guards/             ← JwtAuthGuard, LocalAuthGuard, RolesGuard
│   └── filters/            ← AllExceptionsFilter
├── database/               ← DataSource CLI + seeds
└── modules/                ← 10 feature modules
```

**Patrón clave**: Modular NestJS cada uno con controller, service, entity, DTOs.

### 3. Capa de Datos (PostgreSQL 16 + pgvector)

7 entidades implementadas:
- `users` → auth, perfiles de usuario
- `licitaciones` → licitaciones de Mercado Público
- `perfil_proveedor` → perfil de matching
- `ai_analyses` → resultados de análisis IA
- `user_ai_config` → config de IA por usuario (cifrada)
- `user_credentials` → credenciales de API externas (cifradas)

### 4. Capa de Servicios Externos

| Servicio | Propósito | Estado |
|----------|-----------|--------|
| PostgreSQL 16 + pgvector | Datos + búsquedas semánticas | ✅ Activo |
| Redis 7 | Caché + colas Bull | ✅ Activo |
| Mercado Público API | Scraping licitaciones | ✅ Activo |
| AWS Bedrock (Claude Haiku) | Análisis de bases con IA | ✅ Activo |
| AWS Textract | OCR fallback para PDFs | ✅ Activo |
| Transbank WebPay Plus | Pagos | 🚧 Stub |

## Puertos y URLs

| Servicio | URL | Puerto |
|----------|-----|--------|
| Frontend (dev) | http://localhost:3000 | 3000 |
| API (dev) | http://localhost:8000/v1 | 8000 |
| Swagger | http://localhost:8000/docs | 8000 |
| PostgreSQL | postgresql://localhost:5432/licitapp | 5432 |
| Redis | redis://localhost:6379 | 6379 |

## Dominios de Negocio

```mermaid
graph TD
    A[Proveedor] -->|Configura perfil| B[Radar]
    A -->|Sube PDF| C[AI Analysis]
    A -->|Postula| D[Licitación]
    B -->|Scoring 0-100| D
    C -->|Requisitos/Riesgos| A
    E[ChileCompra] -->|API scraping| D
    F[Admin] -->|Gestiona| D
    G[Sistema] -->|Scraper cron| E
```

## Estados de Licitación

```
vigente ──→ cerrada ──→ adjudicada
  │                      │
  └──→ suspendida        └──→ anulada
  └──→ anulada
```

## Tipos de Proceso

| Tipo | Descripción |
|------|-------------|
| licitacion_publica | Licitación pública (>1000 UTM) |
| compra_agil | Compra Ágil (<1000 UTM) |
| trato_directo | Trato Directo |
| consulta_mercado | Consulta al Mercado |

## Roles de Usuario

| Rol | Descripción |
|-----|-------------|
| proveedor | Usuario estándar que busca licitaciones |
| comprador | Usuario que publica licitaciones |
| admin | Administrador del sistema |
| super_admin | Súper administrador (seed only) |
