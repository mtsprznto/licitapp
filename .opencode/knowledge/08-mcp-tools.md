---
name: mcp-tools
description: Complete reference for codebase-memory-mcp MCP tools — how to query the knowledge graph for Licitapp
---

# MCP Tools — codebase-memory-mcp Reference

Este documento describe cómo usar las 14 herramientas MCP de codebase-memory-mcp en el contexto de Licitapp.

## Setup

El MCP server ya está configurado en `opencode.json`:

```json
"mcp": {
  "codebase-memory-mcp": {
    "command": "codebase-memory-mcp",
    "args": ["--log-level=error"]
  }
}
```

### Instalación (si no está instalado)

```bash
curl -fsSL https://raw.githubusercontent.com/DeusData/codebase-memory-mcp/main/install.sh | bash
```

### Indexar el proyecto

```
/index          → Indexa todo el codebase
```

O manualmente:
```
codebase-memory-mcp index_repository '{"repo_path": "/path/to/licitapp"}'
```

---

## 1. Indexación

### `index_repository`
Indexa el repositorio completo en el knowledge graph.

```json
{
  "repo_path": "/mnt/d/LLLIT/Code-W11/licitapp"
}
```
**Output**: `{ "status": "indexed", "nodes": 12453, "edges": 48721, "duration_ms": 4521 }`

**Cuándo usarlo**: Al iniciar sesión por primera vez, o después de cambios estructurales grandes.

### `list_projects`
Lista todos los proyectos indexados.

```json
{}
```
**Output**: `[{ "name": "licitapp", "nodes": 12453, "edges": 48721, "last_indexed": "2026-07-14T..." }]`

**Cuándo usarlo**: Para verificar que Licitapp está indexado y ver estadísticas.

### `index_status`
Estado de indexación de un proyecto.

```json
{
  "project": "licitapp"
}
```

### `delete_project`
Eliminar un proyecto del grafo.

```json
{
  "project": "licitapp"
}
```

---

## 2. Consultas Estructurales

### `search_graph`
Búsqueda estructural por nombre, etiqueta, archivo.

```json
{
  "project": "licitapp",
  "name_pattern": ".*Licitacion.*",
  "label": "Class",
  "file_pattern": "*.entity.ts",
  "limit": 20
}
```

**Labels útiles para Licitapp**: `Class`, `Function`, `Method`, `Interface`, `Route`, `Module`, `File`, `Type`

**Cuándo usarlo**:
- Encontrar todas las clases que contienen "Licitacion" → `{ name_pattern: ".*Licitacion.*", label: "Class" }`
- Encontrar todos los endpoints de una ruta → `{ label: "Route", file_pattern: "*licitaciones*" }`
- Buscar un decorador específico → `{ name_pattern: ".*Public.*", label: "Function" }`

### `trace_path`
BFS traversal — quién llama a una función y a quién llama.

```json
{
  "project": "licitapp",
  "function_name": "AuthService.login",
  "direction": "both",
  "depth": 3
}
```

**Direcciones**: `inbound` (quién llama), `outbound` (a quién llama), `both`

**Cuándo usarlo**:
- Entender el flujo completo de login: trace `AuthService.login` depth=3 both
- Ver qué controllers usan un service: trace `LicitacionesService.findAll` inbound depth=2
- Impacto de cambiar una función: trace `MatchingService.calculateScore` outbound depth=3

### `query_graph`
Consultas estilo Cypher sobre el grafo.

```cypher
// Encontrar todos los controllers y sus rutas
MATCH (c:Class)-[:DEFINES]->(m:Method)
WHERE c.name CONTAINS 'Controller'
RETURN c.name, collect(m.name) as methods
LIMIT 20

// Encontrar todos los imports de un módulo específico
MATCH (f:File)-[:IMPORTS]->(dep:File)
WHERE f.name CONTAINS 'auth.module'
RETURN f.name, dep.name

// Encontrar funciones que nadie llama (dead code)
MATCH (f:Function)
WHERE NOT EXISTS { (f)<-[:CALLS]-() }
  AND NOT f.name CONTAINS 'main'
  AND NOT f.name CONTAINS 'constructor'
RETURN f.name, f.file
LIMIT 10
```

**Cuándo usarlo**: Análisis complejos que search_graph/trace_path no cubren.

### `get_graph_schema`
Obtener el schema completo del grafo.

```json
{
  "project": "licitapp"
}
```
**Output**: Lista todos los tipos de nodos, edges, y propiedades disponibles.

**Cuándo usarlo**: Siempre antes de hacer queries Cypher complejas.

### `get_code_snippet`
Leer el código fuente de una función/clase por qualified name.

```json
{
  "project": "licitapp",
  "qualified_name": "licitapp.apps.api.src.modules.auth.auth.service.AuthService.login",
  "max_lines": 50
}
```

**Cuándo usarlo**: Cuando necesitas ver la implementación exacta de una función específica sin abrir el archivo completo.

---

## 3. Análisis

### `get_architecture`
Vista general del codebase.

```json
{
  "project": "licitapp"
}
```
**Output**:
```json
{
  "languages": ["TypeScript", "JavaScript", "CSS"],
  "packages": ["apps/api", "apps/web", "packages/shared", "packages/ui"],
  "entry_points": ["apps/api/src/main.ts", "apps/web/src/app/layout.tsx"],
  "routes": ["/v1/auth/login", "/v1/licitaciones", ...],
  "hotspots": ["modules/auth/auth.service.ts", "modules/licitaciones/licitaciones.service.ts"],
  "clusters": [...]
}
```

**Cuándo usarlo**: Al empezar una sesión para entender el panorama general. Reemplaza docenas de reads de archivos.

### `detect_changes`
Mapea el git diff a símbolos afectados + análisis de impacto.

```json
{
  "project": "licitapp"
}
```
**Output**:
```json
{
  "changed_files": ["apps/api/src/modules/auth/auth.service.ts"],
  "affected_symbols": [
    { "name": "AuthService.login", "type": "Method", "risk": "high" },
    { "name": "AuthService.refresh", "type": "Method", "risk": "medium" }
  ],
  "blast_radius": ["AuthController", "LocalAuthGuard", ...]
}
```

**Cuándo usarlo**: Antes de commit para entender el impacto de los cambios. O cuando te piden evaluar el riesgo de una modificación.

### `search_code`
Grep-like sobre archivos indexados.

```json
{
  "project": "licitapp",
  "pattern": "AES-256-GCM",
  "limit": 10
}
```

**Cuándo usarlo**: Similar a grep pero limitado a archivos indexados. Más rápido que grep cuando el proyecto ya está indexado.

---

## 4. Arquitectura

### `manage_adr`
CRUD para Architecture Decision Records (ADRs). Persiste decisiones a través de sesiones.

```json
// Listar ADRs
{ "action": "list", "project": "licitapp" }

// Crear ADR
{
  "action": "create",
  "project": "licitapp",
  "title": "Usar UUIDs para primary keys en lugar de IDs autoincrementales",
  "context": "Necesitábamos IDs únicos distribuibles...",
  "decision": "Usar @PrimaryGeneratedColumn('uuid') en todas las entidades...",
  "consequences": "Pros: IDs únicos globalmente, seguros... Contras: más espacio en BD..."
}

// Leer ADR
{ "action": "read", "project": "licitapp", "adr_id": 1 }

// Actualizar ADR
{ "action": "update", "project": "licitapp", "adr_id": 1, "status": "superseded" }
```

**Cuándo usarlo**:
- Cuando tomas una decisión arquitectónica importante → crear ADR
- Cuando necesitas recordar por qué se hizo algo → leer ADRs
- Cuando una decisión anterior queda obsoleta → actualizar estado

---

## 5. Trazas

### `ingest_traces`
Ingerir trazas de runtime para validar edges HTTP_CALLS.

```json
{
  "project": "licitapp",
  "traces": [
    {
      "source": "GET /v1/licitaciones",
      "target": "LicitacionesController.findAll",
      "count": 150
    }
  ]
}
```

---

## Patrones de Uso en Licitapp

### Escenario 1: Entender un flujo nuevo
```
1. get_architecture(project="licitapp")
2. search_graph(name_pattern=".*Auth.*", label="Class")
3. trace_path(function_name="AuthService.login", direction="both", depth=3)
```

### Escenario 2: Debuggear un bug
```
1. detect_changes(project="licitapp")
2. trace_path(function_name="FuncionConBug", direction="inbound", depth=3)
3. get_code_snippet(qualified_name="...")
```

### Escenario 3: Analizar impacto de cambios
```
1. detect_changes(project="licitapp")
2. Para cada símbolo afectado con risk="high":
   trace_path(function_name=symbol, direction="outbound", depth=3)
```

### Escenario 4: Descubrir código muerto
```
1. query_graph(query="MATCH (f:Function) WHERE NOT EXISTS { (f)<-[:CALLS]-() } AND NOT f.name CONTAINS 'main' RETURN f.name, f.file LIMIT 20", project="licitapp")
```

### Escenario 5: Mapa de rutas API
```
1. query_graph(query="MATCH (c:Class)-[:DEFINES]->(m:Method) WHERE c.name CONTAINS 'Controller' RETURN c.name, collect(m.name) as methods", project="licitapp")
```

## Token Savings

| Consulta | Sin MCP (grep+read) | Con MCP | Ahorro |
|----------|---------------------|---------|--------|
| "¿Qué llama a AuthService.login?" | ~15 archivos leídos (~25K tokens) | 1 trace_path (~400 tokens) | **98%** |
| "Arquitectura general" | ~40 reads (~80K tokens) | 1 get_architecture (~2K tokens) | **97%** |
| "Impacto de cambiar X" | ~20 archivos (~35K tokens) | 1 detect_changes (~800 tokens) | **98%** |
