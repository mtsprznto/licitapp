---
name: decision-trees
description: Decision trees for common development tasks — create endpoint, add entity, new page, new module, fix bug
---

# Decision Trees

## Árbol 1: Crear un Nuevo Endpoint API

```
¿Necesito un nuevo endpoint?
│
├── ¿Es CRUD de una entidad existente?
│   ├── Sí → ¿El módulo ya tiene controller+service?
│   │   ├── Sí → Agregar método al controller existente
│   │   │   ├── GET → @Get() + @Query() params
│   │   │   ├── POST → @Post() + @Body() DTO
│   │   │   ├── PUT → @Put(':id') + @Param() + @Body()
│   │   │   └── DELETE → @Delete(':id') + @Param()
│   │   └── No → Crear controller + service (ver Árbol 4)
│   │
│   └── No → ¿Es una operación compleja?
│       ├── Sí → Nuevo service method, controller lo llama
│       └── No → Probablemente sobra (¿realmente necesario?)
│
├── ¿Requiere validación?
│   ├── Sí → Crear DTO con class-validator
│   │   ├── @IsString(), @IsEmail(), @IsEnum(), etc.
│   │   ├── @ApiProperty() para Swagger
│   │   └── DTO naming: <Operacion>Dto
│   └── No → Validar igual por seguridad (whitelist:true)
│
├── ¿Requiere auth?
│   ├── Sí → JwtAuthGuard por defecto (no hacer nada)
│   │   ├── ¿Roles específicos? → @Roles('admin')
│   │   └── NO agregar @Public()
│   └── No → @Public() decorator
│
├── ¿Query params complejos?
│   ├── Sí → Crear QueryDto con @IsOptional() fields
│   └── No → @Query() individual params
│
└── ¿Requiere paginación?
    ├── Sí → page + limit params, return PaginatedResponse<T>
    └── No → return array o single object
```

## Árbol 2: Agregar una Nueva Entidad TypeORM

```
¿Necesito una nueva tabla?
│
├── 1. Crear archivo: modules/<name>/entities/<name>.entity.ts
│
├── 2. Decorar clase:
│   ├── @Entity({ name: 'snake_case_plural' })
│   ├── @PrimaryGeneratedColumn('uuid') → id!: string
│   ├── @Column() para cada campo
│   │   ├── { name: 'snake_case' }
│   │   ├── type según datos: varchar, text, decimal(15,2), jsonb, boolean, timestamptz
│   │   └── nullable: true si opcional
│   ├── @Index() en columnas de búsqueda frecuente
│   ├── @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
│   └── @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
│
├── 3. REGLA CRÍTICA: TODOS los campos con `!`
│   ✓ @Column() campo!: string;
│   ✗ @Column() campo: string;  ← ERROR TS2564
│
├── 4. ¿FK a otra entidad?
│   ├── NO crear @ManyToOne / @OneToMany (sin constraints)
│   └── Sí → columna uuid simple: usuarioId: string;
│
├── 5. Crear DTOs
│   ├── Create<Entity>Dto → @ApiProperty() + class-validator
│   └── Update<Entity>Dto → @PartialType(CreateDto)
│
├── 6. Registrar en módulo:
│   @Module({ imports: [TypeOrmModule.forFeature([Entity])] })
│
└── 7. ¿Otro módulo necesita la entidad?
    └── Exportar: exports: [TypeOrmModule.forFeature([Entity])]
```

## Árbol 3: Crear una Nueva Página en Next.js

```
¿Necesito una nueva ruta/página?
│
├── 1. Ubicar en App Router
│   ├── app/<ruta>/page.tsx → URL exacta
│   ├── app/<ruta>/[id]/page.tsx → URL dinámica
│   └── app/(group)/<ruta>/page.tsx → route group
│
├── 2. ¿Server o Client Component?
│   ├── ¿Necesita hooks (useState, useEffect, useQuery)?
│   │   ├── Sí → Client ('use client')
│   │   │   ├── ¿Fetch de datos? → TanStack Query
│   │   │   └── ¿Solo UI? → useState + eventos
│   │   └── No → Server (por defecto)
│   │       ├── ¿Fetch de datos? → fetch() directo
│   │       └── ¿Página estática? → JSX puro
│   │
│   └── Estrategia híbrida:
│       Server page.tsx (layout, fetch inicial)
│       Client components importados para interactividad
│       └── Ejemplo: DetalleLicitacionPage + DetalleTabs
│
├── 3. Estados a cubrir
│   ├── Loading → Skeleton (animate-pulse bg-gray-100)
│   ├── Empty → Mensaje + CTA
│   ├── Error → Banner rojo + reintentar
│   └── Success → Datos renderizados
│
├── 4. Layout
│   ├── ¿Requiere auth? → Poner en (dashboard) route group
│   ├── ¿Requiere sidebar? → DashboardLayout ya lo provee
│   └── ¿404? → notFound() o card con link volver
│
└── 5. Links a detalle
    └── SIEMPRE usar lic.id (UUID)
        ✓ /dashboard/licitaciones/${lic.id}
        ✗ /dashboard/licitaciones/${lic.mercadopublico_id}
```

## Árbol 4: Crear un Nuevo Módulo NestJS

```
¿Necesito un nuevo módulo?
│
├── 1. Crear estructura:
│   mkdir -p modules/<name>/{entities,dto}
│   touch modules/<name>/{<name>.module.ts,<name>.controller.ts,<name>.service.ts}
│   touch modules/<name>/entities/.gitkeep
│   touch modules/<name>/dto/.gitkeep
│
├── 2. Module file:
│   @Module({
│     imports: [TypeOrmModule.forFeature([Entity])],
│     controllers: [Controller],
│     providers: [Service],
│     exports: [Service, TypeOrmModule.forFeature([Entity])],
│   })
│   export class NameModule {}
│
├── 3. Controller:
│   @Controller('ruta')
│   export class NameController {
│     constructor(private readonly service: NameService) {}
│     // métodos...
│   }
│
├── 4. Service:
│   @Injectable()
│   export class NameService {
│     constructor(
│       @InjectRepository(Entity)
│       private readonly repo: Repository<Entity>,
│     ) {}
│     // métodos async...
│   }
│
├── 5. ¿Necesita DTOs?
│   ├── Sí → crear en dto/ con class-validator + @ApiProperty()
│   └── No → crear igualmente .gitkeep
│
└── 6. Registrar en app.module.ts
    imports: [NameModule, ...]
```

## Árbol 5: Diagnosticar un Bug

```
¿Bug reportado?
│
├── ¿Frontend o Backend?
│   ├── Frontend:
│   │   ├── ¿Error en UI? → Revisar console.error + Network tab
│   │   ├── ¿Datos incorrectos? → Revisar TanStack Query devtools
│   │   ├── ¿401/redirect loop? → Revisar auth store + interceptors
│   │   │   └── Problema común: _hasHydrated no se setea
│   │   └── ¿Rendering issue? → Server vs Client component boundary
│   │
│   └── Backend:
│       ├── ¿Error 4xx? → Revisar validación DTOs + guards
│       ├── ¿Error 5xx? → AllExceptionsFilter + logs
│       ├── ¿Datos incorrectos? → Revisar TypeORM query
│       └── ¿Performance? → Revisar N+1 queries + índices
│
├── ¿Auth problem?
│   ├── ¿Token expirado? → Interceptor refresh
│   ├── ¿Refresh falla? → Cookie path /v1/auth/refresh
│   ├── ¿Roles incorrectos? → @Roles() + userType match
│   └── ¿CORS? → APP_URL + withCredentials
│
└── ¿BD problem?
    ├── ¿Migración falló? → synchronize:true en dev
    ├── ¿Datos no persisten? → Revisar transaction
    └── ¿Constraint violation? → onConflict strategy
```

## Árbol 6: Integrar una Dependencia Externa

```
¿Necesito una librería nueva?
│
├── 1. ¿Ya está instalada?
│   ├── Sí → usarla (ver lista en AGENTS.md)
│   └── No →
│       ├── ¿Está en la lista de NO instaladas?
│       │   ├── shadcn/ui, framer-motion, @phosphor-icons/react
│       │   └── PEDIR CONFIRMACIÓN antes de instalar
│       └── No está en ninguna lista → preguntar al usuario
│
├── 2. ¿Package o DevDependency?
│   ├── Runtime → dependencies
│   └── Dev only → devDependencies
│
├── 3. ¿Dónde instalarlo?
│   ├── apps/api → pnpm --filter api add <pkg>
│   ├── apps/web → pnpm --filter web add <pkg>
│   └── packages/* → pnpm --filter <pkg> add <lib>
│
└── 4. Verificar peer dependencies
    └── pnpm-lock.yaml + build test
```

## Árbol 7: Validar un Commit Antes de Crearlo

```
¿Listo para commit?
│
├── 1. pnpm lint → ¿Errores?
│   ├── Sí → arreglar, no commitees con lint errors
│   └── No → continuar
│
├── 2. pnpm typecheck → ¿Errores?
│   ├── Sí → arreglar tipos
│   └── No → continuar
│
├── 3. pnpm test → ¿Fallos?
│   ├── Sí → arreglar tests
│   └── No → continuar (o no hay tests aún)
│
├── 4. ¿Secrets hardcodeados?
│   ├── Sí → mover a .env, actualizar .env.example
│   └── No → continuar
│
├── 5. Code review con @review
│   └── ¿Issues encontrados?
│       ├── Sí → arreglar
│       └── No → continuar
│
└── 6. Commit
    git add <archivos> && git commit -m "tipo(scope): mensaje"
    └── Tipo: feat|fix|refactor|chore|docs|test|style
```

## Árbol 8: Debuggear el Scraper

```
¿Scraper no funciona?
│
├── ¿API key (ticket) configurada?
│   ├── CHILECOMPRA_TICKET en .env
│   └── No → usar fallback seeds (funciona igual en dev)
│
├── ¿Timeout de red?
│   ├── ChileCompra API a veces es lenta
│   └── Fallback automático a seeds
│
├── ¿Datos duplicados?
│   └── Upsert via onConflict mercadopublico_id → idempotente
│
├── ¿Cron no se ejecuta?
│   ├── ScheduleModule.forRoot() en app.module.ts
│   └── Verificar Redis (Bull queue dependency)
│
└── POST /v1/scraper/sync → forzar sync manual
```

## Árbol 9: Debuggear Auth

```
¿Auth no funciona?
│
├── Frontend
│   ├── ¿Hard refresh (Ctrl+R) redirige a login?
│   │   └── _hasHydrated no funciona → revisar onRehydrateStorage
│   ├── ¿401 loop infinito?
│   │   └── Revisar single-flight refresh + _retry flag
│   ├── ¿Cookie no se envía?
│   │   └── withCredentials: true en apiClient
│   └── ¿Token no se guarda?
│       └── localStorage key: 'licitapp-auth'
│
└── Backend
    ├── ¿JWT_SIGNING_TOKEN configurado?
    │   └── .env.example → TODO
    ├── ¿Refresh token no coincide?
    │   └── bcrypt.compare vs hash en DB
    ├── ¿Cookie no se setea?
    │   └── path: '/v1/auth/refresh'
    └── ¿Public route da 401?
        └── @Public() decorator faltante
```
