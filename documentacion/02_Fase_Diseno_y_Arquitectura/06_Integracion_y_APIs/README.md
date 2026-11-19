# 06. Integración y APIs — Kotton Kids AI

> **Fase del SDLC:** Fase 02 · Diseño y Arquitectura  
> **Arquitectura oficial de esta área:** Ver [`ARCHITECTURE.md`](ARCHITECTURE.md) (*Arquitectura REST Contract-First Síncrona con Cadena de Fallback*) · Enlace a la [Arquitectura Principal](../ARCHITECTURE.md).  
> **Contratos congelados:** [`CONTRATOS_JSON.md`](CONTRATOS_JSON.md) · [`openapi.yaml`](openapi.yaml).

---

## 1. Objetivo

Establecer un contrato inequívoco y versionado entre el **Frontend (`api.ts`)**, el **Backend Java (`/api/v1/*`)** y el **Backend Python ML (`/ml/*`)** para permitir desarrollo en paralelo sin desajustes de campos, tipos ni manejo de errores.

---

## 2. ¿Por qué Contract-First REST Síncrono?

1. **Conversación en tiempo real:** Paku atiende por texto y voz esperando respuestas en menos de 2 segundos (`RNF-002`); HTTP REST síncrono sobre `localhost` responde en milisegundos sin la complejidad de brokers de mensajes.
2. **Compatibilidad 1:1 con el Frontend existente:** Congelar los DTOs de Java en `camelCase` alineados a `src/types/product.ts` evita reescribir la UI ya construida.
3. **Aislamiento de fallos:** Definir timeouts y cadena de *fallback* directamente en el contrato de integración garantiza que la tienda nunca se caiga si uno de los backends locales no está encendido.

---

## 3. ¿Cómo se Implementa?

- **Especificación ejecutable:** [`openapi.yaml`](openapi.yaml) (OpenAPI 3.1.0) sirve como fuente única para DTOs de Java, esquemas Pydantic de FastAPI y cliente `api.ts`.
- **Proxy de desarrollo:** `codigo/in-no-va/vite.config.ts` redirige `/api/v1` → `http://127.0.0.1:8080`.
- **Comunicación interna Java → Python y externa Java → LLM:** `MlHttpAdapter` usa `RestClient` hacia `http://127.0.0.1:8000/ml/*`, mientras `SpringAiChatAdapter` consume el proveedor LLM externo vía **Spring AI** (API Key en variable de entorno, con degradación local a `ml-svm` si falta llave o falla cuota).

---

## 4. Buenas Prácticas Aplicadas

- **Errores normalizados (RFC 9457):** Todas las respuestas de error usan `application/problem+json` con `type`, `title`, `status`, `detail` e `instance`.
- **Idempotencia en escritura (`RFC 9110`):** `POST /api/v1/quotations` soporta `Idempotency-Key` (UUID v4) para proteger reintentos de red contra duplicación de cotizaciones.
- **Versionado explícito:** Prefijo `/api/v1/*` en Java para evolucionar contratos sin romper consumidores.
