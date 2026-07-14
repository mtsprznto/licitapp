---
name: data-flow
description: Complete data flow diagrams — request lifecycle, auth flow, scraper pipeline, AI analysis, radar scoring
---

# Data Flow

## 1. Request Lifecycle (General)

```
Browser/Client
    │
    ▼
Next.js (Server Component)
    │  fetch() directo a API
    ▼
NestJS main.ts
    │  helmet → cors → cookie-parser → versioning → ValidationPipe
    ▼
NestJS Router (/v1/*)
    │
    ├── @Public() → skip JWT guard
    └── JWT required
        │
        ▼
    Controller
        │  @Get(), @Post(), etc.
        ▼
    Service
        │  Lógica de negocio
        ▼
    TypeORM Repository
        │
        ├── PostgreSQL query
        └── Redis cache (if applicable)
        ▼
    Response DTO
        │  class-transformer serialization
        ▼
    JSON Response
```

## 2. Authentication Flow

### Registro
```
[RegisterForm] → POST /v1/auth/register
    │  { email, password, name, userType }
    ▼
AuthController.register()
    │
    ▼
AuthService.register()
    ├── UsersService.existsByEmail() → check duplicado
    ├── bcrypt.hash(password)
    ├── UsersService.create() → INSERT user
    ├── jwtService.signAsync() → access token (JWT_SIGNING_TOKEN, 15min)
    ├── jwtService.signAsync() → refresh token (JWT_REFRESH_SIGNING_TOKEN, 7d)
    ├── bcrypt.hash(refresh) → guardar en DB
    ├── res.cookie('refreshToken', refresh, { httpOnly, secure, sameSite, path })
    └── return { accessToken, user }
```

### Login
```
[LoginForm] → POST /v1/auth/login (LocalAuthGuard)
    │  { email, password }
    ▼
LocalStrategy.validate()
    ├── UsersService.findByEmail()
    ├── bcrypt.compare(password, user.passwordHash)
    └── return user
    ▼
AuthService.login()
    ├── Genera access + refresh tokens
    ├── Hashea refresh → DB
    ├── Setea cookie httpOnly
    └── return { accessToken, user }
    ▼
Zustand store: setAuth(user, accessToken)
```

### Refresh Token
```
Axios interceptor (proactivo: token expira <5min)
    │  O reactivo: 401 response
    ▼
POST /v1/auth/refresh (cookie httpOnly)
    │
    ▼
AuthService.refresh()
    ├── Extrae refresh token de cookie
    ├── Busca user por ID en JWT payload del access token
    ├── bcrypt.compare(refresh, user.refreshTokenHash)
    ├── Genera NUEVO par access+refresh (rotation)
    ├── Reemplaza hash en DB
    ├── Setea nueva cookie
    └── return { accessToken }
    ▼
LocalStorage: guardar nuevo accessToken
```

### Axios Interceptors (Frontend)

```
Request Interceptor:
1. Leer token de localStorage
2. ¿Token expira en <5min?
   ├── Sí: doRefresh() (single-flight)
   └── No: continuar
3. Set Authorization: Bearer <token>

Response Interceptor:
1. ¿Error 401?
   ├── ¿Ya intentó refresh? (original._retry)
   │   ├── Sí: clearAuth(), redirect /login
   │   └── No: doRefresh(), retry original request
   └── No: reject error

doRefresh() (single-flight):
   if refreshPromise exists → return existing promise
   POST /v1/auth/refresh(withCredentials)
   save new token
   clear refreshPromise
```

## 3. Scraper Pipeline

```
┌─────────────────────────────────────────────────────────┐
│                   SCHEDULER (Cron)                       │
│  Boot: OnModuleInit → auto-seed (20 licitaciones)       │
│  Daytime: */30 8-20 * * * → sync parcial               │
│  Nightly: 0 2 * * * → sync completo                    │
└─────────────────────────┬───────────────────────────────┘
                          ▼
┌─────────────────────────────────────────────────────────┐
│              ScraperService.syncLicitaciones()           │
│                                                          │
│  1. GET https://api.mercadopublico.cl/...                │
│     ├── Éxito → mapear respuesta a entidad              │
│     └── Falla/timeout → fallback a 20 seeds             │
│                                                          │
│  2. Upsert: TypeORM save() con onConflict                │
│     constraint: mercadopublico_id                        │
│     → idempotente, actualiza si existe                  │
│                                                          │
│  3. Enriquecimiento (POST /v1/scraper/enrich)            │
│     → datos adicionales por licitación                  │
└─────────────────────────┬───────────────────────────────┘
                          ▼
                    Licitacion entity
                    PostgreSQL table
```

### Seed Data (fallback automático)

20 licitaciones hardcodeadas con:
- 14 vigentes, 4 cerradas, 2 adjudicadas
- Organismos reales chilenos
- Distribución regional variada
- Montos entre $5M y $500M CLP

## 4. AI Analysis Flow

```
[DetalleTabs.tsx - Tab "Análisis IA"]
    │  Subir PDF o pegar texto
    ▼
POST /v1/ai/analyze (File upload)
    │  o
POST /v1/ai/analyze-text (texto)
    │
    ▼
AiController
    │  FileInterceptor('file') 10MB limit
    ▼
AiService
    │
    ├── 1. Obtener config IA del usuario (desencriptada)
    │      UserAiConfigService.getDecryptedConfig()
    │
    ├── 2. Extraer texto del PDF
    │      ├── Tier 1: pdf-parse (texto nativo)
    │      └── Tier 2: AWS Textract OCR (si pdf-parse da <100 chars)
    │
    ├── 3. Analizar con Claude Haiku
    │      BedrockProvider.analyze(texto, config)
    │      ├── Converse API con prompt especializado
    │      └── Prompt: "Analiza estas bases de licitación chilena..."
    │
    ├── 4. Guardar resultado
    │      AiAnalysis: { licitacionId, usuarioId, contenido (jsonb), tokensUsados }
    │
    └── 5. Devolver resultado estructurado
         {
           resumen_ejecutivo: string,
           requisitos: RequisitoAnalizado[],
           riesgos: RiesgoAnalizado[],
           criterios_evaluacion: CriterioEvaluacion[],
           recomendacion?: string
         }
```

## 5. Radar / Matching Flow

```
[Proveedor configura perfil]
    │  PUT /v1/proveedores/perfil
    │  { rubros: ['TI','Consultoría'], regiones: ['Metropolitana'],
    │    palabrasClave: ['software','desarrollo'], montoMin: 10_000_000, ... }
    ▼
ProveedoresService.upsertPerfil()
    ▼
PerfilProveedor guardado en PostgreSQL
    │
    ▼
[Proveedor abre Radar]
    │  GET /v1/proveedores/radar?limit=20
    ▼
ProveedoresService.getRadar()
    │
    ├── 1. Obtener perfil del proveedor
    ├── 2. Obtener licitaciones vigentes
    └── 3. Para cada licitación:
         │
         ▼
    MatchingService.calculateScore(perfil, licitacion)
         │
         ├── rubroScore   = matchRubro(rubros[], categoria) × 0.35
         ├── regionScore  = matchRegion(regiones[], region) × 0.25
         ├── keywordScore = matchKeywords(palabras[], titulo+desc) × 0.20
         ├── montoScore   = matchMonto(min, max, estimado) × 0.10
         └── urgenciaScore = matchUrgencia(fechaCierre) × 0.10
         │
         ▼
    Score 0-100 + razones de asignación
    │
    ▼
Lista ordenada por score descendente
```

### Normalización Unicode para Matching

```ts
// Importante: Chile usa vocales acentuadas
// "evaluación" vs "evaluacion" → normalizar a NFD
function normalize(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}
```

## 6. Frontend Data Fetching Map

```
┌──────────────────────────────────────────────────────────────────┐
│                    PROVIDERS LAYER                                │
│  QueryClientProvider (staleTime: 60s global, retry: 1)           │
│  SessionGuard (hydration + JWT check on mount)                   │
└──────────────────────────────────────────────────────────────────┘
         │
         ▼
┌──────────────────────────────────────────────────────────────────┐
│                    SERVER COMPONENTS (fetch directo)              │
│                                                                  │
│  Dashboard:                                                      │
│    GET /v1/licitaciones?estado=vigente&limit=1  → total vigentes │
│    GET /v1/licitaciones?estado=adjudicada&limit=1 → total adj.   │
│    GET /v1/licitaciones/recomendadas?limit=10                    │
│    Promise.all([...]) → paralelo                                 │
│                                                                  │
│  Detalle Licitación:                                             │
│    GET /v1/licitaciones/:id                                      │
│    404 → NotFound card                                           │
└──────────────────────────────────────────────────────────────────┘
         │
         ▼
┌──────────────────────────────────────────────────────────────────┐
│                    CLIENT COMPONENTS (TanStack Query)             │
│                                                                  │
│  useLicitaciones(filters) →                                      │
│    queryKey: ['licitaciones', cleanFilters]                      │
│    staleTime: 30s                                               │
│    debounce 400ms en search                                      │
│                                                                  │
│  useRadar(limit=20) →                                            │
│    queryKey: ['radar', 'list', limit]                            │
│    staleTime: 5min                                              │
│    refetchInterval: 5min                                         │
│                                                                  │
│  usePerfil() →                                                   │
│    queryKey: ['radar', 'perfil']                                  │
│    staleTime: 10min                                             │
│                                                                  │
│  useUpdatePerfil() → mutation                                    │
│    onSuccess: invalidate ['radar'] queries                       │
└──────────────────────────────────────────────────────────────────┘
```
