---
name: frontend-nextjs
description: Next.js frontend conventions for Licitapp — App Router, Server/Client Components, TanStack Query
compatibility: opencode
metadata:
  type: architecture
  domain: frontend
---

## Server vs Client Component boundary

REGLAS para decidir:

| Situación | Componente |
|-----------|-----------|
| Fetch de datos en página de detalle | Server (fetch directo) |
| Página estática sin interactividad | Server |
| Lista con filtros y paginación | Client (TanStack Query) |
| Formularios con validación | Client |
| Hooks de React (useState, useEffect) | Client |
| Eventos (onClick, onSubmit) | Client |
| Layout estático sin estado | Server |
| Auth guard con redirect | Client |

## Data fetching patterns

### Server Component (página de detalle)
```tsx
// app/(dashboard)/dashboard/licitaciones/[id]/page.tsx
interface PageProps {
  params: Promise<{ id: string }>;
}
export default async function DetallePage({ params }: PageProps) {
  const { id } = await params;
  const res = await fetch(`${API_URL}/v1/licitaciones/${id}`, { cache: 'no-store' });
  if (!res.ok) return <NotFound />;
  const lic = await res.json();
  return <DetalleView licitacion={lic} />;
}
```

### TanStack Query (listas reactivas)
```tsx
// hooks/useLicitaciones.ts
export function useLicitaciones(filters: LicitacionFilters = {}) {
  return useQuery({
    queryKey: ['licitaciones', cleanFilters(filters)],
    queryFn: () => apiClient.get('/licitaciones', { params: cleanFilters(filters) }).then(r => r.data),
    staleTime: 30_000,
  });
}
```

### Query key factory pattern
```ts
const radarKeys = {
  all:    ['radar'],
  list:   (limit: number) => ['radar', 'list', limit],
  perfil: () => ['radar', 'perfil'],
};

// Invalidation
queryClient.invalidateQueries({ queryKey: radarKeys.list(20) });
```

## Axios API Client

```ts
const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/v1',
  withCredentials: true,
});
```

## Páginas existentes

| Ruta | Archivo | Tipo |
|------|---------|------|
| `/` | `app/page.tsx` | Server |
| `/login` | `app/(auth)/login/page.tsx` | Server + Client Form |
| `/register` | `app/(auth)/register/page.tsx` | Server + Client Form |
| `/dashboard` | `app/(dashboard)/dashboard/page.tsx` | Server wrapper |
| `/dashboard/licitaciones` | `app/(dashboard)/dashboard/licitaciones/page.tsx` | Client |
| `/dashboard/licitaciones/[id]` | `app/(dashboard)/dashboard/licitaciones/[id]/page.tsx` | Server |
| `/dashboard/alertas` | `app/(dashboard)/dashboard/alertas/page.tsx` | Client |
| `/dashboard/perfil` | `app/(dashboard)/dashboard/perfil/page.tsx` | Client |
