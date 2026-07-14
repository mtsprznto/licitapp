---
name: deployment
description: Infrastructure, deployment, environment variables, CI/CD, Docker configuration
---

# Deployment & Infrastructure

## Arquitectura de Infraestructura

```
┌─────────────────────────────────────────────────────────────────┐
│                      PRODUCTION                                  │
│                                                                  │
│  ┌──────────────────────────────┐   ┌────────────────────────┐  │
│  │        Vercel                │   │      AWS EC2            │  │
│  │  ┌────────────────────────┐  │   │  ┌──────────────────┐  │  │
│  │  │   Next.js 16 App       │  │   │  │  NestJS 11 API   │  │  │
│  │  │   (App Router)         │  │   │  │  (Node 20+)      │  │  │
│  │  └────────────────────────┘  │   │  └──────────────────┘  │  │
│  │         Edge Network         │   │         │               │  │
│  └──────────────────────────────┘   └─────────┼───────────────┘  │
│                                                │                  │
│  ┌─────────────────────────────────────────────┼──────────────┐  │
│  │                  AWS RDS / Managed PG       │              │  │
│  │  ┌─────────────────────┐  ┌──────────────┐  │              │  │
│  │  │ PostgreSQL 16       │  │  Redis 7     │  │              │  │
│  │  │ + pgvector          │  │  (ElastiCache│  │              │  │
│  │  └─────────────────────┘  │   o similar) │  │              │  │
│  │                            └──────────────┘  │              │  │
│  └──────────────────────────────────────────────┘              │  │
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │              AWS Services                                   │  │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐  │  │
│  │  │ AWS Bedrock   │  │ AWS Textract │  │ AWS Secrets Mgr  │  │  │
│  │  │ Claude Haiku  │  │ (OCR)        │  │ (encryption keys)│  │  │
│  │  └──────────────┘  └──────────────┘  └──────────────────┘  │  │
│  │  ┌──────────────┐  ┌──────────────┐                         │  │
│  │  │ S3 (docs)    │  │ CloudWatch   │                         │  │
│  │  └──────────────┘  └──────────────┘                         │  │
│  └────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                       LOCAL (Docker)                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ PostgreSQL 16│  │  Redis 7     │  │ API (pnpm --filter)  │  │
│  │ + pgvector   │  │              │  │ Web (pnpm --filter)  │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘  │
│  docker-compose up -d                                           │
└─────────────────────────────────────────────────────────────────┘
```

## Docker Local

### docker-compose.yml

```yaml
services:
  postgres:
    image: pgvector/pgvector:pg16
    container_name: licitapp_postgres
    restart: unless-stopped
    env_file: postgres.env
    ports: ["5432:5432"]
    volumes: [postgres_data:/var/lib/postgresql/data]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U licitapp_user -d licitapp"]

  redis:
    image: redis:7-alpine
    container_name: licitapp_redis
    restart: unless-stopped
    command: redis-server --maxmemory 256mb --maxmemory-policy allkeys-lru --save ""
    ports: ["6379:6379"]
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]

volumes:
  postgres_data:
```

### Variables Docker

**postgres.env:**
```
POSTGRES_DB=licitapp
POSTGRES_USER=licitapp_user
POSTGRES_PASSWORD=<tu-contrasena-local>
```

## Variables de Entorno

### apps/api/.env

```bash
# ─── App ───
NODE_ENV=development
PORT=8000
APP_URL=http://localhost:3000

# ─── JWT ───
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d
JWT_SIGNING_TOKEN=<generar con: node -e "console.log(require('crypto').randomBytes(64).toString('hex'))">
JWT_REFRESH_SIGNING_TOKEN=<generar con: crypto.randomBytes(64).toString('hex')>

# ─── Base de datos ───
DATABASE_URL=postgresql://licitapp_user:<password>@localhost:5432/licitapp
DB_SSL=false

# ─── Redis ───
REDIS_URL=redis://localhost:6379

# ─── IA ───
OPENAI_API_KEY=TODO
ANTHROPIC_API_KEY=TODO
PINECONE_API_KEY=TODO
PINECONE_INDEX=licitaciones

# ─── ChileCompra ───
CHILECOMPRA_TICKET=TODO

# ─── Transbank ───
TBK_ENVIRONMENT=integration
TBK_COMMERCE_CODE=
TBK_API_KEY=

# ─── Email ───
EMAIL_FROM=noreply@licitapp.cl
SENDGRID_API_KEY=TODO

# ─── AWS ───
AWS_REGION=us-east-1
S3_BUCKET=licitapp-bases-docs
AWS_ACCESS_KEY_ID=TODO
AWS_SECRET_ACCESS_KEY=TODO

# ─── Sentry ───
SENTRY_DSN=

# ─── Encryption ───
CREDENTIAL_ENCRYPTION_KEY=<generar con: crypto.randomBytes(32).toString('hex')>
```

### apps/web/.env.local

```bash
NEXT_PUBLIC_API_URL=http://localhost:8000/v1
```

### Referencia Rápida de Generación de Keys

| Variable | Comando | Longitud |
|----------|---------|----------|
| JWT_SIGNING_TOKEN | `crypto.randomBytes(64).toString('hex')` | 128 chars hex |
| JWT_REFRESH_SIGNING_TOKEN | `crypto.randomBytes(64).toString('hex')` | 128 chars hex |
| CREDENTIAL_ENCRYPTION_KEY | `crypto.randomBytes(32).toString('hex')` | 64 chars hex |
| ENCRYPTION_KEY | `crypto.randomBytes(32).toString('hex')` | 64 chars hex |

## CI/CD Pipeline (futuro)

### Pull Request
```
PR opened
├── pnpm install
├── pnpm lint
├── pnpm typecheck
├── pnpm test
└── pnpm build
```

### Deploy
```
Merge to main
├── Vercel: Deploy web (automatic)
│   └── pnpm --filter web build
└── AWS EC2: Deploy api
    └── Docker build + push ECR + deploy
```

## Comandos de Setup para Nuevo Desarrollador

```bash
# 1. Clonar
git clone <repo>
cd licitapp

# 2. Instalar
pnpm install

# 3. Configurar entorno
cp postgres.env.example postgres.env   # editar password
cp apps/api/.env.example apps/api/.env # generar keys
cp apps/web/.env.example apps/web/.env.local

# 4. Iniciar servicios
docker-compose up -d

# 5. Seed (opcional)
cd apps/api
node -r tsconfig-paths/register -r ts-node/register src/database/seeds/seed-users.ts

# 6. Iniciar desarrollo
pnpm dev  # o pnpm --filter api dev + pnpm --filter web dev en terminales separadas
```

## URLs de Desarrollo

| Servicio | URL |
|----------|-----|
| Frontend | http://localhost:3000 |
| API | http://localhost:8000/v1 |
| Swagger | http://localhost:8000/docs |
| PostgreSQL | localhost:5432 |
| Redis | localhost:6379 |
