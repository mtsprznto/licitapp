# Licitapp

Plataforma SaaS para modernizar las compras públicas chilenas. Conecta proveedores con licitaciones de Mercado Público mediante un radar inteligente, análisis de bases con IA y seguimiento de postulaciones.

## Stack

| Capa | Tecnología |
|------|-----------|
| Frontend | Next.js 16 · React 18 · TypeScript · Tailwind CSS |
| Backend | NestJS 11 · TypeORM · PostgreSQL 16 + pgvector · Redis · Bull |
| IA | AWS Bedrock (Claude Haiku) · AWS Textract (OCR) · OpenAI (opcional) |
| Auth | JWT (access 60min + refresh 7d) · httpOnly cookies |
| Pagos | Transbank WebPay Plus · Patpass (suscripciones) |
| Infra | Vercel (frontend) · AWS EC2 (backend) · Docker (local) |

## Funcionalidades

- **Radar de licitaciones** — scoring personalizado por rubro, región y palabras clave del perfil del proveedor
- **Análisis de bases con IA** — sube el PDF de bases y obtiene requisitos, riesgos y criterios de evaluación
- **Credenciales por usuario** — cada usuario configura su propio proveedor de IA (Bedrock bearer token, access key o IAM role)
- **Scraper ChileCompra** — sincronización periódica con la API oficial de Mercado Público
- **Postulación asistida** — copiloto con checklist y guía paso a paso

## Setup local

### Requisitos

- Node.js 20+
- pnpm 10+
- Docker Desktop

### Instalación

```bash
# 1. Clonar e instalar dependencias
git clone <url>
cd licitapp
pnpm install

# 2. Variables de entorno
cp postgres.env.example postgres.env          # editar: DB_PASSWORD
cp apps/api/.env.example apps/api/.env        # editar: JWT_SIGNING_TOKEN, etc.
cp apps/web/.env.example apps/web/.env.local  # editar: NEXT_PUBLIC_API_URL

# 3. Levantar PostgreSQL + Redis
docker-compose up -d

# 4. Backend
pnpm --filter api dev

# 5. Frontend (otra terminal)
pnpm --filter web dev
```

### URLs

| Servicio | URL |
|----------|-----|
| Frontend | http://localhost:3000 |
| API | http://localhost:8000/v1 |
| Swagger | http://localhost:8000/docs |

## Estructura del monorepo

```
licitapp/
├── apps/
│   ├── api/          # NestJS — REST API
│   └── web/          # Next.js — Frontend
├── packages/
│   ├── shared/       # Tipos compartidos
│   └── ui/           # Componentes base (futuro)
├── docker-compose.yml
└── pnpm-workspace.yaml
```

## Variables de entorno requeridas

Ver `apps/api/.env.example` y `apps/web/.env.example` para la lista completa.

Las variables sensibles (JWT secrets, encryption key, API keys de IA) **nunca se commitean** — solo los `.env.example` con valores `TODO`.

## Credenciales de IA

Cada usuario configura sus propias credenciales en `/perfil` → sección **Credenciales de IA**. Se almacenan cifradas con AES-256-GCM. El servidor nunca ve las claves en texto plano.

Proveedores soportados:
- **AWS Bedrock** — bearer token, access key o IAM role
- **OpenAI** — API key (próximamente)

## Licencia

MIT
