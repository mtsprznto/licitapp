---
name: critical-rules
description: Non-negotiable development rules — TypeORM, components, encryption, UUIDs, data formatting
---

# Critical Rules — Non-Negotiable

Estas reglas son de aplicación OBLIGATORIA. Cualquier código que las viole debe ser rechazado en code review.

---

## 🚨 REGLA #1: TypeORM Entities — Definite Assignment

**TODAS** las propiedades de entidades TypeORM deben usar `!` (definite assignment assertion).

### Por qué
`tsconfig.json` raíz tiene `strictPropertyInitialization: true`. TypeScript exige que todas las propiedades de clase sean inicializadas en el constructor. TypeORM las inicializa automáticamente, pero TS no lo sabe → error TS2564.

### Correcto ✅
```ts
@Entity({ name: 'licitaciones' })
export class Licitacion {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'titulo', type: 'varchar', length: 500 })
  titulo!: string;

  @Column({ name: 'monto_estimado', type: 'decimal', precision: 15, scale: 2, nullable: true })
  montoEstimado?: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
```

### Incorrecto ❌
```ts
@Entity({ name: 'licitaciones' })
export class Licitacion {
  @PrimaryGeneratedColumn('uuid')
  id: string;  // ← ERROR TS2564

  @Column({ name: 'titulo' })
  titulo: string;  // ← ERROR TS2564
}
```

### Excepciones
- Propiedades optional con `?`: `montoEstimado?: string` (nullable en BD)
- Estas NO usan `!` porque pueden ser undefined

---

## 🚨 REGLA #2: Snake Case en Base de Datos

TODOS los nombres de columna y tabla deben usar snake_case.

### Correcto ✅
```ts
@Entity({ name: 'perfil_proveedor' })
export class PerfilProveedor {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'usuario_id', type: 'uuid' })
  usuarioId!: string;

  @Column({ name: 'palabras_clave', type: 'jsonb', nullable: true })
  palabrasClave?: string[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
```

### Razón
- Consistencia con convenciones PostgreSQL
- Las queries en pgAdmin/DBeaver se leen naturalmente
- Evita conflictos con palabras reservadas de SQL

---

## 🚨 REGLA #3: Server Components por Defecto

**SIEMPRE** empezar como Server Component. Solo agregar `'use client'` cuando sea estrictamente necesario.

### Correcto ✅
```tsx
// app/dashboard/licitaciones/[id]/page.tsx — Server Component
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lic = await fetchLicitacion(id);
  return (
    <div>
      <h1>{lic.titulo}</h1>
      <DetalleTabs licitacion={lic} />  {/* Client component leaf */}
    </div>
  );
}
```

### Incorrecto ❌
```tsx
'use client';  // ← innecesario, no hay hooks aquí
export default function Page({ params }: { params: { id: string } }) {
  // fetch con useEffect en vez de server component
}
```

### Cuándo usar Client Component
- Hooks de React: useState, useEffect, useRef, useCallback
- Eventos: onClick, onSubmit, onChange
- TanStack Query: useQuery, useMutation
- Context API o providers
- estado interactivo (toggle, tabs, modales)

---

## 🚨 REGLA #4: Links a Detalle Usan UUID

**SIEMPRE** usar `lic.id` (UUID) para links a detalle. NUNCA usar `mercadopublico_id`.

### Correcto ✅
```tsx
<Link href={`/dashboard/licitaciones/${lic.id}`}>
  Ver detalle
</Link>
```

### Incorrecto ❌
```tsx
<Link href={`/dashboard/licitaciones/${lic.mercadopublico_id}`}>
  Ver detalle
</Link>
```

### Razón
- UUID es el PK de la tabla (indexado, sin conflictos)
- `mercadopublico_id` es un ID externo que puede cambiar o ser null

---

## 🚨 REGLA #5: Montos como String → Number()

El campo `monto_estimado` llega de PostgreSQL como string (tipo decimal). **SIEMPRE** convertir a Number() antes de operaciones matemáticas.

### Correcto ✅
```tsx
const monto = Number(lic.monto_estimado);
const formatted = formatMonto(monto);
```

### Incorrecto ❌
```tsx
const formatted = formatMonto(lic.monto_estimado);  // ← string sin convertir
```

---

## 🚨 REGLA #6: No Hardcodear Secrets

**NUNCA** poner tokens, API keys, passwords, JWT secrets en el código.

### Correcto ✅
```ts
// .env.example
JWT_SIGNING_TOKEN=TODO

// código
const secret = process.env['JWT_SIGNING_TOKEN'];
if (!secret) throw new Error('JWT_SIGNING_TOKEN not configured');
```

### Incorrecto ❌
```ts
const secret = 'my-super-secret-key-12345';  // ← hardcodeado
```

---

## 🚨 REGLA #7: Cifrado AES-256-GCM

Toda credencial de usuario (API keys de IA, tokens) debe ir cifrada en reposo.

### Reglas
- `CREDENTIAL_ENCRYPTION_KEY`: 32 bytes hex (256 bits)
- IV único por operación de cifrado, nunca reutilizar
- Algoritmo: AES-256-GCM (autenticado)
- NUNCA devolver keys desencriptadas en respuestas API

### Correcto ✅
```ts
const { encrypted, iv, authTag } = encrypt(plaintext, key);
// Guardar encrypted + iv + authTag en JSONB
// Al leer: decrypt(encrypted, iv, authTag, key)
// NUNCA devolver plaintext al frontend
```

### Dónde se aplica
- UserCredential → crypto.util.ts (CREDENTIAL_ENCRYPTION_KEY)
- UserAiConfig → encryption.service.ts (ENCRYPTION_KEY)

---

## 🚨 REGLA #8: No Instalar Librerías Sin Confirmación

| Librería | Estado |
|----------|--------|
| shadcn/ui | ❌ NO instalar sin preguntar |
| framer-motion | ❌ NO instalar sin preguntar |
| @phosphor-icons/react | ❌ NO instalar sin preguntar |

---

## 🚨 REGLA #9: DTOs con class-validator + Swagger

TODO DTO debe tener decoradores de validación Y documentación Swagger.

### Correcto ✅
```ts
import { IsEmail, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ example: 'user@email.com', description: 'Email del usuario' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'Password123!', description: 'Contraseña' })
  @IsString()
  @MinLength(8)
  password!: string;
}
```

---

## 🚨 REGLA #10: Refresh Token Rotation

Cada refresh token emitido invalida el anterior (rotation).

### Flujo
```
1. Login → emite access(15min) + refresh(7d)
2. Refresh → verifica refresh actual (bcrypt.compare)
3. Rotation → genera NUEVO refresh, hashea, guarda en DB
4. Viejo refresh ya no funciona (hash reemplazado)
5. Si alguien usa refresh antiguo → posible token theft → INVALIDAR TODO
```

---

## 🚨 REGLA #11: TanStack Query Key Factory

Usar query key factory pattern para evitar keys inconsistentes.

### Correcto ✅
```ts
const radarKeys = {
  all:    ['radar'],
  list:   (limit: number) => ['radar', 'list', limit],
  perfil: () => ['radar', 'perfil'],
};

// Invalidación precisa
queryClient.invalidateQueries({ queryKey: radarKeys.all });
```

### Incorrecto ❌
```ts
queryClient.invalidateQueries({ queryKey: ['radar'] }); // ok pero menos granular
// Keys escritas inline inconsistentes: ['radar','list'] vs ['radar','lista']
```

---

## 🚨 REGLA #12: ValidationPipe Global

El ValidationPipe global en main.ts usa:
```ts
app.useGlobalPipes(new ValidationPipe({
  whitelist: true,           // elimina campos no decorados
  transform: true,           // transforma tipos automáticamente
  forbidNonWhitelisted: true, // ERROR si llegan campos extra
}));
```

Esta configuración NO se debe cambiar. Protege contra inyección por campos extra en DTOs.
