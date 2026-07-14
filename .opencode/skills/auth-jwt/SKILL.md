---
name: auth-jwt
description: JWT authentication flow for Licitapp — frontend (Zustand + axios) and backend (Passport + cookies)
compatibility: opencode
metadata:
  type: architecture
  domain: fullstack
---

## Backend Auth Flow

### Token pair
- Access token: 15min expiry, signed with `JWT_SIGNING_TOKEN`
- Refresh token: 7d expiry, signed with `JWT_REFRESH_SIGNING_TOKEN`
- Refresh token hasheado con bcrypt y almacenado en DB (columna `refresh_token_hash`)

### Refresh rotation
Cada refresh:
1. Verifica refresh token actual contra hash en DB
2. Genera NUEVO par access+refresh
3. Hashea y reemplaza refresh token en DB
4. Setea nueva httpOnly cookie

### Guards
- `JwtAuthGuard` — default global en app module, usa @Public() para eximir
- `LocalAuthGuard` — login (email+password)
- `RolesGuard` — verifica userType contra @Roles()

### Decoradores
- `@Public()` — set metadata isPublic: true
- `@Roles('admin', 'proveedor')` — set metadata roles[]

### Cookie config
```ts
res.cookie('refreshToken', refreshToken, {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/v1/auth/refresh',
  maxAge: 7 * 24 * 60 * 60 * 1000,
});
```

## Frontend Auth Flow

### Zustand store
```ts
useAuthStore = create(persist(
  (set) => ({
    user: null, token: null, isAuthenticated: false,
    _hasHydrated: false,
    setAuth: (user, token) => set({ user, token, isAuthenticated: true }),
    clearAuth: () => set({ user: null, token: null, isAuthenticated: false }),
    setHasHydrated: (v) => set({ _hasHydrated: v }),
  }),
  { name: 'licitapp-auth', onRehydrateStorage: () => (state) => state?.setHasHydrated(true) }
));
```

### Token refresh single-flight
```ts
let refreshPromise: Promise<string> | null = null;
async function doRefresh(): Promise<string> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = axios.post('/v1/auth/refresh', {}, { withCredentials: true })
    .then(res => { setToken(res.data.accessToken); return res.data.accessToken; })
    .finally(() => { refreshPromise = null; });
  return refreshPromise;
}
```

### Proactive refresh (request interceptor)
- Antes de cada request, verificar si token expira en <5min
- Si expira pronto, hacer refresh antes de enviar

### Reactive refresh (response interceptor)
- En 401, intentar refresh una vez
- Si falla, limpiar auth y redirigir a /login
- Flag _retry para evitar loops infinitos

### Session guard
- Espera _hasHydrated antes de decidir
- Verifica expiración al montar
- Silent refresh si es necesario
- Spinner durante hydration
