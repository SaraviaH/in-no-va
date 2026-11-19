# ARCHITECTURE.md — Integración y APIs

> **Referencia a la Arquitectura Principal:** [`../ARCHITECTURE.md`](../ARCHITECTURE.md)  
> **Nombre Oficial de la Arquitectura:** **Arquitectura REST Contract-First Síncrona (OpenAPI 3.1 + RFC 9457) con Cadena de Fallback**  
> **Contratos detallados:** [`CONTRATOS_JSON.md`](CONTRATOS_JSON.md) · [`openapi.yaml`](openapi.yaml).

---

## 1. Diagrama de Secuencia End-to-End (Camino Feliz y Cadena de Fallback)

```mermaid
sequenceDiagram
    actor C as Cliente
    participant F as Frontend (src/services/api.ts)
    participant J as Backend Java (:8080 /api/v1/*)
    participant DB as Base de Datos (PostgreSQL / H2)
    participant P as Backend Python ML (127.0.0.1:8000 /ml/*)
    participant L as LLM Externo (vía Spring AI)

    C->>F: Consulta a Paku ("pijama suave de bebe")
    F->>J: POST /api/v1/assistant/query (timeout 1500ms)
    J->>P: POST /ml/recommend (timeout 1200ms)
    alt Python ML responde OK
        P-->>J: 200 { predicted_category, confidence, cluster_meanshift, is_outlier, substitute_product_ids }
        J->>DB: Consulta telas activas y sustitutos vigentes
        DB-->>J: Fichas técnicas reales
        alt Spring AI con API Key activa
            J->>L: Prompt + fichas públicas recuperadas (cero PII)
            L-->>J: Redacción conversacional natural
            J-->>F: 200 AssistantResponse (source: "spring-ai+ml-svm")
        else Sin API Key o error de cuota LLM
            J-->>F: 200 AssistantResponse con plantilla local (source: "ml-svm")
        end
    else Python ML apagado / timeout
        J->>DB: Consulta de respaldo por usos/palabras clave en BD
        DB-->>J: Telas coincidentes
        J-->>F: 200 AssistantResponse (source: "java-fallback")
    end
    alt Backend Java apagado / timeout
        F->>F: Ejecuta motor heurístico local en api.ts (source: "local-fallback")
    end
    F->>F: Filtra actions[] con validateAssistantAction()
    F-->>C: Muestra respuesta, tarjetas y acciones válidas
```

---

## 2. Reglas de Comunicación, Timeouts e Idempotencia

| Dimensión | Regla Congelada |
| :--- | :--- |
| **Frontera Front → Java** | `/api/v1/*` vía proxy Vite en `dev`, timeout `1500 ms` (lecturas/asistente) y `3000 ms` (cotización). |
| **Frontera Java → Python ML** | `127.0.0.1:8000/ml/*`, `connectTimeout: 400 ms`, `readTimeout: 1200 ms`, sin reintentos ciegos que bloqueen al usuario. |
| **Idempotencia** | `POST /api/v1/quotations` acepta `Idempotency-Key` (UUID v4) protegido por índice `UNIQUE` en BD; reintento con mismo payload retorna la cotización creada, con distinto payload retorna `409 Conflict`. |
| **Catálogo de Errores** | RFC 9457 (`application/problem+json`) para `400`, `404`, `409`, `422` y `503`. |
