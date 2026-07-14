---
name: ai-analysis
description: AI analysis engine for Licitapp — PDF extraction, Bedrock Claude Haiku, structured analysis
compatibility: opencode
metadata:
  type: domain
  domain: backend
---

## Pipeline de análisis

1. **PDF extraction** (2-tier):
   - Tier 1: pdf-parse (texto nativo)
   - Tier 2: AWS Textract OCR (fallback si pdf-parse da poco texto)
2. **Bedrock Converse API** con Claude Haiku
3. **Resultado estructurado**: JSON con requisitos, riesgos, criterios

## Prompt especializado

- Prompts en español para compras públicas chilenas
- System prompt + user prompt builder en `prompts/licitacion-analysis.ts`
- Conocimiento de: Ley de Compras Públicas (19.886), ChileCompra, Mercado Público

## Resultado del análisis

```ts
interface AnalysisResult {
  resumen_ejecutivo: string;
  requisitos: RequisitoAnalizado[];
  riesgos: RiesgoAnalizado[];
  criterios_evaluacion: CriterioEvaluacion[];
  recomendacion?: string;
  tokensUsados?: number;
}
```

## Entidades

- `AiAnalysis`: licitacionId, usuarioId, tipo, aiProvider, contenido (jsonb), tokensUsados
- `UserAiConfig`: userId, provider, encrypted keys, awsRegion, modelId, authMethod, isActive

## Cifrado de credenciales AI

- AES-256-GCM via EncryptionService (independiente de crypto.util.ts)
- ENCRYPTION_KEY en env (32 bytes hex)
- UserAiConfig almacena keys cifradas en columnas separadas

## Endpoints

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| POST | /v1/ai/analyze | JWT | Subir PDF para análisis |
| POST | /v1/ai/analyze-text | JWT | Analizar texto directo |
| GET | /v1/ai/analyses/:licitacionId | JWT | Obtener análisis existente |
| GET | /v1/ai/config | JWT | Obtener config AI del usuario |
| PUT | /v1/ai/config | JWT | Guardar/actualizar config AI |
| POST | /v1/ai/config/verify | JWT | Verificar credenciales AI |
| DELETE | /v1/ai/config | JWT | Eliminar config AI |

## Proveedores

- BedrockProvider: AWS Bedrock Claude Haiku auth methods (bearer token, access key, IAM role)
- OpenAiProvider: stub (no implementado)
- Registro via custom provider token AI_PROVIDER
