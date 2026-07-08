# Licitapp

SaaS para modernizar compras publicas chilenas (Mercado Publico).

## Stack

- **Frontend:** Next.js 16 + React 18 + TypeScript + Tailwind + shadcn/ui
- **Backend:** NestJS 10 + TypeORM + PostgreSQL 16 + pgvector + Redis + Bull
- **IA:** OpenAI GPT-4 + Anthropic Claude + Pinecone
- **Pagos:** Transbank WebPay Plus + Patpass
- **Infra:** Vercel (frontend) + AWS EC2 (backend)

## Setup local

```bash
pnpm install
cp postgres.env.example postgres.env   # completar con tu contrasena local
docker-compose up -d
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
pnpm --filter @licitapp/api typeorm migration:run
pnpm dev
```

## URLs

| Servicio | URL |
|----------|-----|
| Frontend | http://localhost:3000 |
| API | http://localhost:8000/v1 |
| Swagger | http://localhost:8000/docs |
| Bull Board | http://localhost:8000/bull-board |
