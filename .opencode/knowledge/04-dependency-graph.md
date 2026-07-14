---
name: dependency-graph
description: Module dependency graph — import relationships, shared entities, service exports
---

# Module Dependency Graph

## NestJS Module Imports

```
app.module.ts
│
├── ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' })
├── TypeOrmModule.forRootAsync(...)
├── BullModule.forRootAsync(...)
├── CacheModule.registerAsync(...)
├── ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }])
├── ScheduleModule.forRoot()
│
├── AuthModule                 ← PassportModule, JwtModule, UsersModule
├── UsersModule                ← TypeOrmModule.forFeature([User])
├── LicitacionesModule         ← TypeOrmModule.forFeature([Licitacion]), ScraperModule
├── ScraperModule              ← TypeOrmModule.forFeature([Licitacion])
├── ProveedoresModule          ← TypeOrmModule.forFeature([PerfilProveedor, Licitacion])
├── AiModule                   ← TypeOrmModule.forFeature([AiAnalysis, UserAiConfig])
├── CredentialsModule          ← TypeOrmModule.forFeature([UserCredential])
├── SearchModule               ← (vacio)
├── PaymentModule              ← (vacio)
└── AlertasModule              ← (vacio)
```

## Module Export/Import Matrix

```
Módulo          Exporta                              Importado por
──────────────────────────────────────────────────────────────────────
UsersModule     UsersService, UsersRepository        AuthModule
                TypeOrmModule.forFeature([User])     
                
AuthModule      (nada)                               app.module.ts

Licitaciones    LicitacionesService                  (nada directo)
Module          TypeOrmModule.forFeature([Licit])    ProveedoresModule (indirecto via ScraperModule)
                
ScraperModule   ScraperService                       LicitacionesModule
                TypeOrmModule.forFeature([Licit])     

Proveedores     ProveedoresService                   (nada directo)
Module          MatchingService

AiModule        AiService, UserAiConfigService       (nada directo)
                EncryptionService

Credentials     CredentialsService                   (nada directo)
Module
```

## Shared Types Dependencies

```
@licitapp/shared (packages/shared/src/types/)
│
├── user.types.ts              → UserType, User, LoginRequest/Response, RegisterRequest
├── licitacion.types.ts        → LicitacionEstado, LicitacionTipo, Licitacion, Filters, PaginatedResponse
├── ai.types.ts                → AnalisisTipo, Riesgo, ContenidoAnalisis, AiAnalysis
└── common.types.ts            → ApiError, SavedSearch, Alerta
    │
    ├── apps/web/src/          → import from '@licitapp/shared'
    └── apps/api/src/          → redefine locally / use shared
```

## Data Flow Dependencies (no-code)

```
AuthModule ────> UsersModule (validate user, find by email)
ScraperModule ──> Licitacion entity (upsert)
LicitacionesModule ──> ScraperModule (re-sync trigger)
ProveedoresModule ──> Licitacion entity (radar queries)
AiModule ────> Licitacion entity (relacionar análisis)
CredentialsModule ──> UsersModule (credenciales por usuario)
```

## Frontend Module Dependencies

```
app/layout.tsx
└── providers.tsx
    ├── QueryClientProvider ← @tanstack/react-query
    └── SessionGuard        ← useAuthStore (Zustand)

app/(dashboard)/layout.tsx
├── useAuthStore         ← auth check + redirect
├── Sidebar.tsx          ← lucide-react icons
└── Header.tsx           ← user info + logout

hooks/
├── useLicitaciones.ts  ← apiClient (axios) + TanStack Query
├── useRadar.ts         ← apiClient + TanStack Query + queryClient
├── useAuth.ts          ← authService + useAuthStore + useRouter
└── useRegister.ts      ← authService + useAuthStore + useRouter

services/
├── auth.service.ts     ← apiClient
├── proveedor.service.ts ← apiClient
└── ai-config.service.ts ← apiClient

components/features/
├── RadarDashboard.tsx  ← useRadar + useLicitacionesRecomendadas
├── DetalleTabs.tsx     ← Licitacion prop (server-passed)
├── SyncButton.tsx      ← apiClient (POST /scraper/sync)
└── AiConfigForm.tsx    ← ai-config.service
```

## Service-to-Service Chain

```
Request → Controller → Service → Repository → DB
                                 ↓
                            External API call
                                 ↓
                            Response mapping → DTO
```

### AuthService internals

```
AuthService
├── UsersService.findByEmail()
├── UsersService.findById()  
├── UsersService.create()
├── JwtService.signAsync()     ← @nestjs/jwt
├── JwtService.verifyAsync()
├── bcrypt.hash()
├── bcrypt.compare()
└── Response → set cookie + return DTO
```

### ProveedoresService internals

```
ProveedoresService
├── getPerfil() → repo.findOne()
├── upsertPerfil() → repo.upsert()
├── getRadar()
│   ├── getPerfil()
│   ├── repo.find(estado: 'vigente')
│   └── MatchingService.calculateScore() × N
└── getRadarStats()
    ├── repo.count(estado: 'vigente')
    ├── repo.count(estado: 'cerrada')
    └── repo.count(estado: 'adjudicada')
```

### AiService internals

```
AiService
├── analyzeFile() → pdf-parse → Bedrock
├── analyzeText() → Bedrock  
├── PdfExtraction
│   ├── pdf-parse (node module)
│   └── AWS Textract (fallback via SDK)
├── BedrockProvider.analyze() → Converse API
├── UserAiConfigService.getDecryptedConfig()
└── AiAnalysis → repo.save()
```

## Third-party Library Dependencies

### Backend (apps/api)
```
@nestjs/common, @nestjs/core, @nestjs/config
@nestjs/jwt, @nestjs/passport, @nestjs/throttler
@nestjs/bull, @nestjs/cache-manager, @nestjs/schedule
@nestjs/swagger, @nestjs/platform-express
typeorm, @nestjs/typeorm, pg, pgvector
passport, passport-jwt, passport-local
bcrypt, cookie-parser, helmet
class-validator, class-transformer
bull, ioredis, @redis/cache-manager
@aws-sdk/client-bedrock-runtime, @aws-sdk/client-textract
pdf-parse, multer
uuid
```

### Frontend (apps/web)
```
next, react, react-dom
@tanstack/react-query
zustand, axios
lucide-react, recharts
@radix-ui/react-dialog, @radix-ui/react-dropdown-menu
@radix-ui/react-select, @radix-ui/react-toast, @radix-ui/react-tooltip
class-variance-authority, tailwind-merge, clsx
date-fns
@licitapp/shared
```

### Shared Package (packages/shared)
```
typescript (devDependency only — pure types package)
```
