---
name: security-model
description: Complete security architecture — authentication, authorization, encryption, data protection
---

# Security Architecture

## 1. Authentication (JWT + httpOnly Cookies)

### Token Strategy

```
┌────────────────────────────────────────────────────────────────┐
│                     TOKEN PAIR SYSTEM                          │
│                                                                │
│  Access Token:                                                  │
│  ├── Algoritmo: HS256                                          │
│  ├── Expira: 15 minutos (JWT_ACCESS_EXPIRY)                    │
│  ├── Firma: JWT_SIGNING_TOKEN (64 bytes hex)                   │
│  ├── Payload: { sub: userId, email, userType }                 │
│  └── Transporte: Authorization: Bearer <token> (header HTTP)   │
│                                                                │
│  Refresh Token:                                                │
│  ├── Algoritmo: HS256                                          │
│  ├── Expira: 7 días (JWT_REFRESH_EXPIRY)                       │
│  ├── Firma: JWT_REFRESH_SIGNING_TOKEN (64 bytes hex)           │
│  ├── Payload: { sub: userId, tokenId }                         │
│  ├── Almacenado en DB: bcrypt hash                             │
│  └── Transporte: httpOnly cookie (Secure, SameSite=Strict)     │
│     Path: /v1/auth/refresh                                     │
└────────────────────────────────────────────────────────────────┘
```

### Flujo de Login

```
POST /v1/auth/login
├── 1. LocalAuthGuard: passport.authenticate('local')
│   ├── findByEmail() → email exists?
│   ├── bcrypt.compare(password, hash) → password match?
│   └── Return User
├── 2. jwtService.sign(payload, { expiresIn: '15m' }) → access token
├── 3. jwtService.sign(payload, { expiresIn: '7d' }) → refresh token
├── 4. bcrypt.hash(refreshToken) → guardar en user.refreshTokenHash
├── 5. Set httpOnly cookie
└── 6. Return { accessToken, user }
```

### Seguridad de Refresh Token

| Medida | Propósito |
|--------|-----------|
| httpOnly | JS no puede leer la cookie (previene XSS) |
| Secure | Solo se envía por HTTPS (excepto localhost) |
| SameSite=Strict | No se envía en requests cross-site (previene CSRF) |
| Path=/v1/auth/refresh | Solo se envía al endpoint de refresh |
| Bcrypt hash en DB | Si hay data leak, no se pueden usar |
| Rotation | Cada refresh invalida el anterior |
| Max 7d | Ventana de exposición limitada |

### Refresh Rotation con Detección de Robo

```ts
async refresh(refreshToken: string): Promise<AuthResponse> {
  // 1. Decodificar refresh token
  const payload = this.jwtService.verify(refreshToken, {
    secret: cfg.get('JWT_REFRESH_SIGNING_TOKEN'),
  });

  // 2. Buscar usuario
  const user = await this.usersService.findById(payload['sub']);

  // 3. Verificar hash
  const isValid = await bcrypt.compare(refreshToken, user.refreshTokenHash);
  if (!isValid) {
    // POSIBLE ROBO: invalidar TODOS los refresh tokens del usuario
    user.refreshTokenHash = null;
    await this.usersService.update(user);
    throw new UnauthorizedException('Token compromised');
  }

  // 4. Rotation: generar nuevo par
  const newAccessToken = ...;
  const newRefreshToken = ...;
  const newHash = await bcrypt.hash(newRefreshToken);
  user.refreshTokenHash = newHash;
  await this.usersService.update(user);

  // 5. Set nueva cookie + return
  return { accessToken: newAccessToken };
}
```

## 2. Authorization (Roles + Guards)

### Guard Chain

```
Request → JwtAuthGuard (global)
           │
           ├── ¿@Public()? → SKIP, permitir acceso
           │
           └── ¿JWT válido? → Extraer payload → req.user
                │
                └── ¿@Roles() definido?
                     │
                     ├── Sí → RolesGuard: user.userType match?
                     │   ├── Sí → permitir
                     │   └── No → 403 Forbidden
                     │
                     └── No → permitir (auth required, sin rol específico)
```

### Roles

| Rol | Acceso | Endpoints típicos |
|-----|--------|-------------------|
| `super_admin` | TODO | Seed only, no hay endpoints específicos aún |
| `admin` | Gestión del sistema | Futuros endpoints admin |
| `proveedor` | Perfil, radar, análisis IA | /proveedores/*, /ai/* |
| `comprador` | Publicar licitaciones | Futuros endpoints comprador |

### Decoradores

```ts
// Marcar ruta como pública (sin JWT)
@Public()
@Get('public-endpoint')

// Requerir roles específicos
@Roles('admin')
@Delete('users/:id')

// Combinación
@Public()
@Roles('admin') // @Public() tiene prioridad → el check de roles se salta
```

## 3. Encryption at Rest

### Dual Encryption System

```
┌─────────────────────────────────────────────────────────────┐
│                   ENCRYPTION SYSTEMS                          │
│                                                              │
│  System 1: Credentials Module                                │
│  ├── Key: CREDENTIAL_ENCRYPTION_KEY (32 bytes hex)          │
│  ├── File: crypto.util.ts                                   │
│  ├── Entity: UserCredential                                  │
│  ├── Almacena: encryptedPayload (jsonb) → { enc, iv, tag }  │
│  └── Uso: API keys de servicios externos (Bedrock, OpenAI)  │
│                                                              │
│  System 2: AI Config                                         │
│  ├── Key: ENCRYPTION_KEY (32 bytes hex)                     │
│  ├── File: encryption.service.ts                             │
│  ├── Entity: UserAiConfig                                    │
│  ├── Almacena: columnas individuales cifradas                │
│  └── Uso: Configuración de IA por usuario                    │
└─────────────────────────────────────────────────────────────┘
```

### AES-256-GCM Implementation

```ts
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const KEY = Buffer.from(process.env['CREDENTIAL_ENCRYPTION_KEY']!, 'hex');
const IV_LENGTH = 16; // 128 bits

export function encrypt(plaintext: string): EncryptedData {
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, KEY, iv);
  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return {
    encrypted,
    iv: iv.toString('hex'),
    authTag: cipher.getAuthTag().toString('hex'),
  };
}

export function decrypt(data: EncryptedData): string {
  const decipher = createDecipheriv(
    ALGORITHM,
    KEY,
    Buffer.from(data.iv, 'hex'),
  );
  decipher.setAuthTag(Buffer.from(data.authTag, 'hex'));
  let decrypted = decipher.update(data.encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}
```

## 4. Input Validation

### ValidationPipe Global (main.ts)

```ts
app.useGlobalPipes(new ValidationPipe({
  whitelist: true,              // Elimina campos no decorados en DTOs
  transform: true,              // Transforma tipos (string "123" → number 123)
  forbidNonWhitelisted: true,   // Error 400 si llegan campos extra
}));
```

Esto previene:
- **Mass assignment**: No se pueden inyectar campos como `isAdmin: true` si no están en el DTO
- **Type confusion**: Strings no pueden pasar donde se esperan números
- **Campos extra**: Cualquier campo no definido en el DTO es rechazado

### DTO Validation Examples

```ts
export class RegisterDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(100)
  @Matches(REGEX_PASSWORD, { message: 'Password must contain uppercase, lowercase, number' })
  password!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @IsEnum(['proveedor', 'comprador'])
  userType!: string;
}
```

## 5. Rate Limiting

```ts
// ThrottlerModule config:
@Module({
  imports: [
    ThrottlerModule.forRoot([{
      ttl: 60000,    // 60 segundos
      limit: 100,    // máximo 100 requests
    }]),
  ],
})
```

## 6. HTTP Security Headers

```ts
// Helmet config (main.ts):
app.use(helmet({
  contentSecurityPolicy: false,  // Deshabilitado por ahora
  crossOriginOpenerPolicy: false, // Deshabilitado por ahora
}));
```

## 7. CORS

```ts
app.enableCors({
  origin: process.env['APP_URL'] || 'http://localhost:3000',
  credentials: true,  // Permite cookies httpOnly
});
```

## 8. Data Exposure Prevention

### Lo que NUNCA debe devolverse en respuestas API

```ts
// User entity tiene estos campos SENSIBLES:
interface User {
  passwordHash: string;       // ❌ NUNCA exponer
  refreshTokenHash: string;   // ❌ NUNCA exponer
  // ✔ UserResponseDto solo devuelve:
  id, email, name, userType, verifiedEmail, createdAt
}

// UserAiConfig:
interface UserAiConfig {
  awsAccessKeyIdEnc: string;       // ❌ NUNCA exponer el valor cifrado
  awsSecretAccessKeyEnc: string;   // ❌ NUNCA exponer
  // ✔ AiConfigResponseDto solo devuelve metadata:
  provider, hasAwsKeys (boolean), isActive, awsRegion, bedrockModelId
}

// UserCredential:
interface UserCredential {
  encryptedPayload: string;  // ❌ NUNCA exponer
  // ✔ CredentialStatusDto solo devuelve:
  provider, isActive, lastUsedAt
}
```

## 9. Security Checklist

### Para código nuevo
- [ ] ¿DTOs tienen class-validator?
- [ ] ¿DTOs tienen @ApiProperty()?
- [ ] ¿Ruta tiene auth correcta (@Public() vs default)?
- [ ] ¿No hay secrets hardcodeados?
- [ ] ¿No se exponen datos sensibles en response?
- [ ] ¿Input sanitizado (whitelist: true)?

### Para code review
- [ ] ¿TypeORM entities usan `!`?
- [ ] ¿Prepared statements (QueryBuilder con :params)?
- [ ] ¿No hay N+1 queries?
- [ ] ¿forbidNonWhitelisted true?
- [ ] ¿Cifrado correcto cuando aplica?
- [ ] ¿Rate limiting considerado?

### Para producción
- [ ] JWT_SIGNING_TOKEN generado y rotado
- [ ] JWT_REFRESH_SIGNING_TOKEN generado y rotado
- [ ] CREDENTIAL_ENCRYPTION_KEY en Secrets Manager
- [ ] ENCRYPTION_KEY en Secrets Manager
- [ ] HTTPS habilitado
- [ ] CORS configurado solo para APP_URL
- [ ] Helmet configurado correctamente
- [ ] Rate limiting activo
- [ ] synchronized: false en producción
