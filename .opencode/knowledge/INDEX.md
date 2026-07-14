---
name: knowledge-index
description: Master index for Licitapp knowledge base — read this first to understand any part of the project
---

# Licitapp — Knowledge Index

Lee este documento PRIMERO cuando necesites entender el proyecto. Es el punto de entrada a todo el conocimiento.

## Cómo usar este índice

```
1. Identifica qué necesitas (feature nueva? bug fix? entender un módulo?)
2. Busca la sección correspondiente abajo
3. Sigue los links a los documentos detallados
```

---

## 📐 1. System Architecture

| Documento | Qué contiene | Cuándo leerlo |
|-----------|-------------|---------------|
| [01-system-map.md](01-system-map.md) | Mapa completo del sistema: frontend ↔ API ↔ BD ↔ servicios externos. Módulos, puertos, dominios. | **Siempre primero** — da el contexto global |
| [04-dependency-graph.md](04-dependency-graph.md) | Grafo de dependencias entre módulos: quién importa a quién, qué exporta cada uno | Cuando toques múltiples módulos |

## 🔄 2. Data Flow

| Documento | Qué contiene | Cuándo leerlo |
|-----------|-------------|---------------|
| [02-data-flow.md](02-data-flow.md) | Flujo de datos end-to-end: request → controller → service → DB → response. Flujo de auth, scraper, AI, radar | Cuando extiendas APIs o features existentes |

## 🧠 3. Decision Trees

| Documento | Qué contiene | Cuándo leerlo |
|-----------|-------------|---------------|
| [03-decision-trees.md](03-decision-trees.md) | Árboles de decisión para tareas comunes: crear endpoint, agregar entidad, nueva página, nuevo módulo | **Siempre antes de escribir código nuevo** |

## 🚫 4. Critical Rules

| Documento | Qué contiene | Cuándo leerlo |
|-----------|-------------|---------------|
| [05-critical-rules.md](05-critical-rules.md) | Reglas no negociables: TypeORM `!`, Server Components, snake_case, cifrado, UUIDs, montos | **Siempre durante code review** |

## 🔒 5. Security Model

| Documento | Qué contiene | Cuándo leerlo |
|-----------|-------------|---------------|
| [06-security-model.md](06-security-model.md) | Arquitectura de seguridad: auth JWT, cifrado, guards, rate limiting, CORS, Helmet, validación | Cuando toques auth, credenciales, o features sensibles |

## 🤖 6. MCP Knowledge Graph

| Documento | Qué contiene | Cuándo leerlo |
|-----------|-------------|---------------|
| [08-mcp-tools.md](08-mcp-tools.md) | Referencia completa de las 14 herramientas MCP de codebase-memory-mcp, ejemplos para Licitapp, patrones de uso, ahorro de tokens | **Antes de explorar código** — es 100× más eficiente que leer archivos |

## 🚀 7. Deployment & Infra

| Documento | Qué contiene | Cuándo leerlo |
|-----------|-------------|---------------|
| [07-deployment.md](07-deployment.md) | Infraestructura completa: Docker, Vercel, AWS EC2, variables de entorno, CI/CD | Cuando configures despliegues o CI/CD |

---

## Quick Reference — Comandos Útiles

### Desarrollo
| Comando | Qué hace |
|---------|----------|
| `pnpm dev` | Inicia todo (turbo dev) |
| `pnpm --filter api dev` | Solo backend NestJS (puerto 8000) |
| `pnpm --filter web dev` | Solo frontend Next.js (puerto 3000) |
| `docker-compose up -d` | BD PostgreSQL 16 + Redis 7 |

### Validación
| Comando | Qué hace |
|---------|----------|
| `pnpm lint` | ESLint en toda la codebase |
| `pnpm typecheck` | TypeScript strict check |
| `pnpm test` | Tests con Jest |
| `pnpm build` | Build producción completo |

### Base de datos
| Comando | Qué hace |
|---------|----------|
| `docker-compose up -d` | Iniciar BD + Redis |
| Seed de usuarios | `node -r tsconfig-paths/register -r ts-node/register src/database/seeds/seed-users.ts` |
| Seed de licitaciones | Automático via OnModuleInit (20 seeds) |

---

## Stack Tecnológico

| Capa | Tecnología | Versión |
|------|-----------|---------|
| Frontend | Next.js (App Router) + React | 16 / 18.3 |
| Backend | NestJS + TypeORM | 11 / latest |
| BD | PostgreSQL + pgvector | 16 |
| Cache/Queue | Redis + Bull | 7 |
| Auth | JWT + Passport + httpOnly cookies | — |
| AI | AWS Bedrock (Claude Haiku) + Textract | — |
| Pagos | Transbank WebPay Plus | — |
| Infra | Docker · Vercel · AWS EC2 | — |
| Package | pnpm + Turborepo | 9 / latest |

---

## Estructura del Monorepo (Rutas Clave)

```
licitapp/
├── apps/
│   ├── api/src/
│   │   ├── main.ts                    ← Bootstrap: NestFactory, middleware, pipes, Swagger
│   │   ├── app.module.ts              ← Root module: imports todos los feature modules
│   │   ├── common/                    ← Cross-cutting: guards, decorators, filters
│   │   ├── database/                  ← DataSource CLI, seeds
│   │   └── modules/                   ← Feature modules (10 módulos)
│   │       ├── auth/                  ← Login, register, refresh, logout
│   │       ├── users/                 ← CRUD usuarios, custom repository
│   │       ├── licitaciones/          ← CRUD licitaciones, filtros, paginación
│   │       ├── proveedores/           ← Perfil, radar, matching engine
│   │       ├── scraper/               ← ChileCompra sync, cron, seeds
│   │       ├── ai/                    ← PDF analysis, Bedrock, config
│   │       ├── credentials/           ← User credential encryption
│   │       ├── search/                ← VACÍO (scaffold)
│   │       ├── payment/               ← VACÍO (scaffold)
│   │       └── alertas/               ← VACÍO (scaffold)
│   └── web/src/
│       ├── app/                       ← App Router pages (8 rutas)
│       │   ├── layout.tsx             ← Root layout + providers
│       │   ├── page.tsx               ← Landing page
│       │   ├── (auth)/                ← login, register
│       │   └── (dashboard)/           ← dashboard, licitaciones, alertas, perfil
│       ├── components/                ← UI components (auth, features, layouts)
│       ├── hooks/                     ← TanStack Query hooks + auth hooks
│       ├── lib/                       ← api-client axios + format utils
│       ├── services/                  ← API service modules
│       ├── store/                     ← Zustand auth store
│       └── types/                     ← Tipos locales (shared en @licitapp/shared)
├── packages/
│   ├── shared/src/types/              ← Tipos compartidos: User, Licitacion, AI, etc.
│   └── ui/                           ← VACÍO (futuro design system)
├── docker-compose.yml                ← PostgreSQL 16 + Redis 7
├── opencode.json                     ← Configuración OpenCode
├── AGENTS.md                         ← Instrucciones generales
└── .opencode/                        ← Agentes, skills, conocimiento
```

## API Endpoints — Resumen Rápido

### Públicos (sin auth)
| Método | Ruta | Módulo |
|--------|------|--------|
| POST | /v1/auth/login | auth |
| POST | /v1/auth/register | auth |
| POST | /v1/auth/refresh | auth |
| GET | /v1/licitaciones | licitaciones |
| GET | /v1/licitaciones/recomendadas | licitaciones |
| GET | /v1/licitaciones/:id | licitaciones |
| POST | /v1/scraper/sync | scraper |
| GET | /v1/scraper/status | scraper |

### Protegidos (JWT)
| Método | Ruta | Módulo |
|--------|------|--------|
| POST | /v1/auth/logout | auth |
| GET | /v1/auth/me | auth |
| GET | /v1/proveedores/perfil | proveedores |
| PUT | /v1/proveedores/perfil | proveedores |
| GET | /v1/proveedores/radar | proveedores |
| GET | /v1/proveedores/radar/stats | proveedores |
| POST | /v1/ai/analyze | ai |
| POST | /v1/ai/analyze-text | ai |
| GET | /v1/ai/analyses/:licitacionId | ai |
| GET/PUT/DELETE | /v1/ai/config | ai |
| GET/PUT/DELETE | /v1/credentials/:provider | credentials |

## Frontend Routes

| Ruta | Tipo | Componente principal |
|------|------|---------------------|
| `/` | Server | Landing page |
| `/login` | Server + Client | LoginForm |
| `/register` | Server + Client | RegisterForm |
| `/dashboard` | Server + Client | RadarDashboard |
| `/dashboard/licitaciones` | Client | Lista con filtros |
| `/dashboard/licitaciones/[id]` | Server | DetalleTabs + SidebarAcciones |
| `/dashboard/alertas` | Client | Alertas (mock) |
| `/dashboard/perfil` | Client | PerfilRadarForm + AiConfigForm |
