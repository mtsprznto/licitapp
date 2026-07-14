# Licitapp — Guía para el agente

Plataforma SaaS para modernizar las compras públicas chilenas. Conecta proveedores con licitaciones de Mercado Público mediante radar inteligente, análisis de bases con IA y seguimiento de postulaciones.

## Stack tecnológico

| Capa | Tecnología |
|------|-----------|
| Frontend | Next.js 16 · React 18.3 · TypeScript 5.5 · Tailwind CSS v3.4 |
| Backend | NestJS 11 · TypeORM · PostgreSQL 16 + pgvector · Redis 7 · Bull |
| IA | AWS Bedrock (Claude Haiku) · AWS Textract (OCR) |
| Auth | JWT (access 15min + refresh 7d) · httpOnly cookies · refresh rotation |
| Pagos | Transbank WebPay Plus · Patpass (futuro) |
| Infra | Docker (local) · Vercel (frontend) · AWS EC2 (backend) |

## Monorepo (pnpm + Turborepo)

```
licitapp/
├── apps/
│   ├── api/          # NestJS — REST API (puerto 8000, prefijo /v1)
│   └── web/          # Next.js — Frontend (puerto 3000)
├── packages/
│   ├── shared/       # Tipos compartidos TypeScript (@licitapp/shared)
│   └── ui/           # Componentes base (pendiente)
├── docker-compose.yml  # PostgreSQL 16 (pgvector) + Redis 7
├── opencode.json       # Configuración de OpenCode
└── .opencode/          # Agentes y comandos custom
```

## MCP — Memoria estructural del código (codebase-memory-mcp)

El proyecto está indexado en un **knowledge graph** con **1,193 nodos** y **2,070 arcos** (relaciones entre funciones, clases, rutas, imports). Esto permite navegar el código sin leer archivos completos.

### Proyecto indexado

```
Nombre: mnt-d-LLLIT-Code-W11-licitapp
Nodos:  1,193
Arcos:  2,070
Modo:   full (análisis semántico incluido)
```

### Herramientas MCP disponibles

| Herramienta | Para qué | Ejemplo en Licitapp |
|-------------|----------|---------------------|
| `get_architecture` | Panorama general del codebase | Reemplaza leer 40 archivos de estructura |
| `search_graph` | Encontrar clases/funciones por nombre | `{ name_pattern: ".*Licitacion.*", label: "Class" }` |
| `trace_path` | Trazar quién llama a qué (inbound/outbound) | `{ function_name: "AuthService.login", direction: "both", depth: 3 }` |
| `detect_changes` | Impacto de cambios no commiteados | Ejecutar antes de cada commit |
| `query_graph` | Consultas complejas estilo Cypher | Dead code detection, route mapping |
| `get_code_snippet` | Leer implementación exacta de una función | Sin leer el archivo completo |
| `manage_adr` | Persistir decisiones arquitectónicas entre sesiones | Crear ADR cuando decidas un patrón importante |
| `search_code` | Grep sobre archivos indexados | Buscar todos los usos de AES-256-GCM |

### Ahorro de tokens

| Consulta | Sin MCP | Con MCP | Ahorro |
|----------|---------|---------|--------|
| "¿Qué llama a X?" | ~25K tokens (15 reads) | ~400 tokens (1 query) | **98%** |
| Arquitectura general | ~80K tokens (40 reads) | ~2K tokens (1 query) | **97%** |
| Impacto de cambios | ~35K tokens (20 reads) | ~800 tokens (1 query) | **98%** |

### Protocolo MCP

1. **Siempre** que necesites entender código, usa herramientas MCP primero (son ~100× más baratas que leer archivos)
2. Usa `search_graph` para descubrir nombres exactos antes de `trace_path`
3. Usa `get_architecture` al menos una vez por sesión
4. Crea ADRs para decisiones arquitectónicas importantes
5. Ejecuta `detect_changes` antes de cada code review

## Comandos de desarrollo

| Comando | Descripción |
|---------|-------------|
| `pnpm dev` | Inicia todo (turbo dev) |
| `pnpm build` | Build completo (turbo build) |
| `pnpm test` | Tests (turbo test) |
| `pnpm lint` | Linter (turbo lint) |
| `pnpm typecheck` | TypeScript check (turbo typecheck) |
| `pnpm --filter api dev` | Solo backend |
| `pnpm --filter web dev` | Solo frontend |
| `docker-compose up -d` | BD + Redis |

## Convenciones backend (NestJS)

### Estructura de módulos
```
modules/<name>/
├── <name>.module.ts      # @Module({ imports: [TypeOrmModule.forFeature([Entity])], controllers, providers, exports })
├── <name>.controller.ts  # @Controller(), routing, decoradores
├── <name>.service.ts     # @Injectable(), lógica de negocio
├── entities/
│   ├── <name>.entity.ts  # @Entity({ name: 'snake_case_plural' })
│   └── .gitkeep
└── dto/
    ├── <name>.dto.ts     # class-validator + @ApiProperty()
    └── .gitkeep
```

### TypeORM entities — REGLA CRÍTICA
Todas las propiedades deben usar `!` (definite assignment assertion) porque `strictPropertyInitialization: true` en tsconfig:

```ts
@Entity({ name: 'licitaciones' })
export class Licitacion {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'titulo', type: 'varchar', length: 500 })
  titulo!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
```

Reglas de entidades:
- Snake_case via `name:` en columnas
- `@Index()` en columnas frecuentemente consultadas
- JSONB para datos flexibles: `{ type: 'jsonb', nullable: true }`
- `decimal(15,2)` para montos
- `timestamptz` para fechas
- FKs son lógicas (columnas uuid), no constraints de BD

### DTOs y validación
- class-validator + class-transformer con ValidationPipe global (whitelist + transform + forbidNonWhitelisted)
- @ApiProperty() / @ApiPropertyOptional() para Swagger
- `@IsEmail()`, `@IsString()`, `@MinLength()`, `@IsEnum()`, `@Matches(REGEX_ONLY_LETTERS_AND_NUMBERS)`, etc.

### Auth
- `JwtAuthGuard` por defecto global (usa `@Public()` para rutas públicas)
- `LocalAuthGuard` para login (email+password)
- `RolesGuard` con `@Roles('admin', 'proveedor')`
- Access token 15min (JWT_SIGNING_TOKEN) + Refresh token 7d (JWT_REFRESH_SIGNING_TOKEN)
- Refresh token: hasheado con bcrypt en DB, rotation en cada refresh
- httpOnly cookie para refresh: Secure, SameSite=Strict, path=/v1/auth/refresh
- User types: `proveedor`, `comprador`, `admin`, `super_admin`

### Encriptación
- AES-256-GCM con CREDENTIAL_ENCRYPTION_KEY (32 bytes hex)
- `crypto.util.ts` para UserCredential
- `encryption.service.ts` para UserAiConfig
- Nunca devolver keys desencriptadas

### Scraper
- 3-tier: ChileCompra API → upsert (onConflict mercadopublico_id) → fallback 20 seeds
- OnModuleInit auto-seed en dev
- Crontab: 30min daytime (8-20) + nightly full sync

### AI
- 2-tier PDF extraction: pdf-parse → AWS Textract OCR fallback
- Bedrock Converse API con Claude Haiku
- Prompts especializados en compras públicas chilenas
- Resultados estructurados: requisitos, riesgos, criterios de evaluación

## Convenciones frontend (Next.js)

### Arquitectura de componentes
- **Server Components por defecto** — solo `'use client'` cuando se necesitan hooks, eventos o estado interactivo
- **Client Components leaf** — minimizar el scope de interactividad
- Páginas server importan componentes client para partes interactivas

### Patrones de data fetching
- **TanStack Query** para listas y datos reactivos
- `direct fetch()` en Server Components para detalle
- staleTime: global 60s, listas 30s, recomendadas 60s
- Query key factory pattern para invalidación estructurada

### API Client (axios)
```ts
apiClient = axios.create({ baseURL, withCredentials: true })
- Request interceptor: refresh proactivo si token expira <5min
- Response interceptor: refresh reactivo en 401 + retry single-flight
```

### Auth frontend
- Zustand + persist middleware (localStorage key: `licitapp-auth`)
- `_hasHydrated` flag previene false logout en hard refresh
- SessionGuard + DashboardLayout con spinner durante hydration

### Diseño (Tailwind CSS v3.4)

| Elemento | Clases |
|----------|--------|
| Primary | `bg-[#185FA5] hover:bg-[#145090] text-white` |
| Accent | `bg-[#1D9E75]` / `text-[#1D9E75]` |
| Fondo | `bg-[#F1EFE8]` |
| Card | `bg-white rounded-xl border border-gray-200 shadow-sm` |
| Botón primary | `bg-[#185FA5] hover:bg-[#145090] text-white rounded-lg px-4 py-2 text-sm font-medium transition-colors active:scale-[0.98]` |
| Botón outline | `border border-gray-200 text-gray-600 hover:bg-gray-50 rounded-lg px-3 py-2` |
| Input | `w-full rounded-lg border px-3.5 py-2.5 text-sm border-gray-300 focus:ring-2 focus:ring-[#185FA5]/20 focus:border-[#185FA5] outline-none transition-colors` |
| Badge vigente | `bg-green-100 text-green-700 text-xs font-medium px-2.5 py-0.5 rounded-full` |
| Badge cerrada | `bg-gray-100 text-gray-600 text-xs font-medium px-2.5 py-0.5 rounded-full` |
| Loader | `animate-spin rounded-full border-2 border-gray-200 border-t-[#185FA5]` |
| Skeleton | `animate-pulse bg-gray-100 rounded` |
| Page header | `text-2xl font-bold text-gray-900 tracking-tight` |

### Tipografía
- `font-heading` → Montserrat (h1, KPIs, brand)
- `font-sans` → DM Sans (default UI)
- `font-body` → Roboto (párrafos, tablas)

### Formateo de datos
- `formatMonto`: Intl.NumberFormat('es-CL', {...}) para montos completos
- `formatMontoMillones`: '$85M CLP' para tablas densas
- `formatFechaRelativa`: date-fns locale es ('en 15 días')
- `formatFecha`: fecha legible corta
- Links a detalle: SIEMPRE usar `lic.id` (UUID), nunca `mercadopublico_id`
- `monto_estimado` llega como string (postgres decimal) → pasar por `Number()` antes de operar

### Librerías no instaladas (NO usar sin confirmación)
- shadcn/ui, framer-motion, @phosphor-icons/react

## Configuración de IA

Cada usuario configura sus credenciales en /perfil → sección Credenciales de IA.
Se almacenan cifradas con AES-256-GCM. El servidor nunca ve las claves en texto plano.

Proveedores: AWS Bedrock (bearer token, access key o IAM role), OpenAI (próximamente)

## Variables de entorno requeridas

Ver `apps/api/.env.example` y `apps/web/.env.example`.
Variables sensibles NUNCA se commitean — solo los `.env.example` con valores `TODO`.

## Seguridad
- No hardcodear secrets
- `forbidNonWhitelisted: true` evita inyección por campos extra
- Rate limiting: 100 req/60s (ThrottlerModule)
- Helmet (CSP/EOP disabled por ahora)
- CORS solo desde APP_URL
- API keys cifradas en reposo
