---
name: design-system
description: Tailwind CSS design system for Licitapp — colors, typography, component classes, layout
compatibility: opencode
metadata:
  type: design
  domain: frontend
---

## Colores

| Token | Hex | Uso |
|-------|-----|-----|
| Primary | `#185FA5` | Botones, links, headers |
| Primary hover | `#145090` | Hover states |
| Secondary / Accent | `#1D9E75` | Éxito, badges verdes |
| Background | `#F1EFE8` | Fondo de página |
| Error | `#A32D2D` | Errores |
| Warning | `#BA7517` | Advertencias |

## Tipografía

- `font-heading` → Montserrat (h1, KPIs, brand)
- `font-sans` → DM Sans (UI default)
- `font-body` → Roboto (párrafos, tablas)

## Componentes

### Botón primary
```tsx
<button className="bg-[#185FA5] hover:bg-[#145090] text-white rounded-lg px-4 py-2 text-sm font-medium transition-colors active:scale-[0.98]">
```

### Botón outline
```tsx
<button className="border border-gray-200 text-gray-600 hover:bg-gray-50 rounded-lg px-3 py-2">
```

### Card
```tsx
<div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
```

### Input
```tsx
<input className="w-full rounded-lg border px-3.5 py-2.5 text-sm border-gray-300 focus:ring-2 focus:ring-[#185FA5]/20 focus:border-[#185FA5] outline-none transition-colors" />
```

### Badge vigente
```tsx
<span className="bg-green-100 text-green-700 text-xs font-medium px-2.5 py-0.5 rounded-full">
```

### Badge cerrada
```tsx
<span className="bg-gray-100 text-gray-600 text-xs font-medium px-2.5 py-0.5 rounded-full">
```

### Loader
```tsx
<div className="animate-spin rounded-full border-2 border-gray-200 border-t-[#185FA5]" />
```

### Skeleton
```tsx
<div className="animate-pulse bg-gray-100 rounded" />
```

### Page header
```tsx
<h1 className="text-2xl font-bold text-gray-900 tracking-tight">
```

## Layout

- Container: `max-w-7xl mx-auto px-6`
- Dashboard: sidebar w-64 + header h-16 + main overflow-y-auto p-6
- Secciones landing: `py-24`
- Espaciado páginas: `space-y-8`
