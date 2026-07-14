---
name: matching-engine
description: Radar matching algorithm for Licitapp — supplier-licitacion relevance scoring
compatibility: opencode
metadata:
  type: domain
  domain: backend
---

## Algoritmo de scoring (0-100)

5 factores ponderados:

| Factor | Peso | Detalle |
|--------|------|---------|
| Rubro | 35pts | Coincidencia entre rubros del proveedor y categoría de la licitación |
| Región | 25pts | Coincidencia geográfica (regiones operativas del proveedor) |
| Keywords | 20pts | Matching de palabras clave del perfil vs título/descripción |
| Monto | 10pts | Qué tan bien calza el monto estimado en el rango del proveedor |
| Urgencia | 10pts | Licitaciones próximas a cerrar suman puntos |

## Implementación

```ts
// matching.service.ts
function calculateScore(perfil: PerfilProveedor, licitacion: Licitacion): number {
  const rubroScore = matchRubro(perfil.rubros, licitacion.categoria) * 0.35;
  const regionScore = matchRegion(perfil.regiones, licitacion.region) * 0.25;
  const keywordScore = matchKeywords(perfil.palabrasClave, licitacion.titulo + licitacion.descripcion) * 0.20;
  const montoScore = matchMonto(perfil.montoMin, perfil.montoMax, licitacion.montoEstimado) * 0.10;
  const urgenciaScore = matchUrgencia(licitacion.fechaCierre) * 0.10;
  return Math.round(rubroScore + regionScore + keywordScore + montoScore + urgenciaScore);
}
```

## Normalización Unicode

- Se normaliza texto a NFD (descomposición) para comparar correctamente caracteres chilenos:
  - Chilean Spanish: "evaluación", "gestión", "licitación"
  - Normalización elimina diferencias de acentuación

## Perfil del proveedor

```ts
interface PerfilProveedor {
  rubros: string[];           // ['TI', 'Consultoría', 'Capacitación']
  regiones: string[];         // ['Metropolitana', 'Valparaíso']
  palabrasClave: string[];    // ['software', 'desarrollo', 'soporte']
  montoMin?: number;
  montoMax?: number;
  rutEmpresa: string;
  estadoHabilidad: string;
}
```

## Endpoints del radar

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | /v1/proveedores/radar?limit=20 | Licitaciones rankeadas para el proveedor |
| GET | /v1/proveedores/radar/stats | Estadísticas del radar (totals por estado) |
| GET | /v1/proveedores/perfil | Obtener perfil del proveedor autenticado |
| PUT | /v1/proveedores/perfil | Actualizar perfil |
