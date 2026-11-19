# 05. Seguridad y Redes — Kotton Kids AI

> **Fase del SDLC:** Fase 02 · Diseño y Arquitectura  
> **Arquitectura oficial de esta área:** Ver [`ARCHITECTURE.md`](ARCHITECTURE.md) (*Arquitectura de Defensa en Profundidad por Zonas de Confianza*) · Enlace a la [Arquitectura Principal](../ARCHITECTURE.md).

---

## 1. Objetivo

Proteger la integridad de las cotizaciones, el catálogo maestro, la privacidad de los usuarios y la estabilidad del motor de Machine Learning definiendo fronteras claras entre el navegador, el **Backend Java** y el **Backend Python ML**.

---

## 2. ¿Por qué esta Estrategia de Seguridad?

1. **No exponer el servicio ML al navegador:** Aislar `codigo/backend-ml` en `127.0.0.1:8000` detrás del Backend Java evita llamadas directas abusivas contra el motor de inferencia.
2. **El cliente nunca es confiable:** Ocultar botones o calcular precios en React no garantiza seguridad; toda validación de IDs, rangos (`1..200`) y precios se aplica en servidor (Java) y se refuerza en base de datos (`CHECK`).
3. **Minimización de datos (`RNF-004`, `RN-007`):** No recopilar ni guardar datos personales innecesarios elimina de raíz el riesgo de filtración de PII en datasets o cotizaciones.

---

## 3. ¿Cómo se Implementa?

- **En Frontend (`api.ts` + `vite.config.ts`):** Proxy `/api/v1` en local y lista blanca `validateAssistantAction()` antes de ejecutar cualquier acción UI.
- **En Backend Java (`:8080`):** Bean Validation (`@Min(1)`, `@Max(200)`, `@Size(max=500)`), recálculo de precios desde BD con `BigDecimal`, CORS restringido al origen del frontend, errores RFC 9457 sin stacktraces y lectura de `SPRING_AI_API_KEY` exclusivamente desde variable de entorno (`.env` en `.gitignore`) enviando al LLM externo únicamente fichas públicas (*grounding*, cero PII).
- **En Backend Python ML (`127.0.0.1:8000`):** Escucha solo en loopback, validación Pydantic v2 y logs libres de información personal.

---

## 4. Buenas Prácticas Aplicadas

- **Defensa en profundidad:** Reglas críticas validadas en Frontend (UX), Backend Java (autoridad de negocio) y SQL (`CHECK` / `FK`).
- **Gestión segura de secretos:** URLs y credenciales de BD mediante variables de entorno, nunca hardcodeadas en commits Git.
- **Sin falsa sensación de seguridad:** Se documenta explícitamente que CORS no autentica clientes y que si se añade un panel administrativo futuro requerirá JWT + RBAC verificado en servidor.
