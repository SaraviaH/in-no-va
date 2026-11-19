# 01. Backend Java Core (`codigo/backend-java/`)

> **Fase del SDLC:** Fase 02 · Diseño y Arquitectura  
> **Arquitectura oficial de esta área:** Ver [`ARCHITECTURE.md`](ARCHITECTURE.md) (*Arquitectura Hexagonal / Puertos y Adaptadores sobre Monolito Modular*) · Enlace a la [Arquitectura Principal](../ARCHITECTURE.md).

---

## 1. Objetivo

Centralizar y proteger toda la **lógica de negocio transaccional** de **Kotton Kids AI**: administración del catálogo textil y stock referencial, **cierre comercial híbrido** (pedidos con pago en pasarela Sandbox + cotizaciones por WhatsApp), orquestación de Paku (combinando **Backend Python ML** + **Spring AI**) y recolección disociada de demanda.

---

## 2. ¿Por qué un Backend Java separado del Backend Python?

1. **Separación de responsabilidades (SRP):** Java es robusto para transacciones ACID, control de concurrencia de stock, exactitud monetaria (`BigDecimal`) y gestión de pedidos/pagos; Python es el estándar para entrenamiento e inferencia ML (`scikit-learn`, `matplotlib`).
2. **Despliegue seguro y puerta única:** En despliegue web (`prod`), solo el Backend Java se expone por HTTPS al Frontend (`/api/v1/*`), manteniendo al servicio Python ML en red privada interna.
3. **Extensibilidad sin reescritura (OCP/DIP):** Gracias a los puertos `PaymentGatewayPort` y `LlmChatPort`, hoy operamos con `SandboxPaymentAdapter` (pago simulado) y mañana podemos enchufar Culqi, Niubiz o Mercado Pago cambiando únicamente el adaptador.

---

## 3. ¿Cómo se Implementa?

- **Framework:** Spring Boot (Java 17/21 LTS) con Spring Web, Spring Data JPA, Bean Validation, **Spring AI** (`ChatClient` con API Key en variable de entorno) y Flyway.
- **Módulos internos:**
  1. `catalogo`: categorías, filtrado/búsqueda, fichas técnicas y stock (`RF-001`, `RF-002`).
  2. `cotizacion`: validación de ítems (`1..200`), recálculo de `totalReferencial` en servidor con `BigDecimal`, persistencia con `Idempotency-Key` y resumen WhatsApp (`RF-007`, `RF-008`).
  3. `pedido`: checkout directo, validación de datos mínimos del cliente con consentimiento, control de stock con bloqueo optimista (`@Version`), cobro vía `PaymentGatewayPort` (`SandboxPaymentAdapter` — cero PAN/CVV) y emisión de comprobante `PED-XXXX` (`RF-011`, `RF-012`, `RF-013`).
  4. `asistente`: orquestación de Python ML (`MlHttpAdapter`), cruce con BD real y redacción natural vía **Spring AI** (`SpringAiChatAdapter`) con *grounding* estricto y *fallback* (`RF-003`, `RF-005`, `RF-006`).

---

## 4. Buenas Prácticas Aplicadas

- **Dominio libre de framework:** Entidades e invariantes (`RN-001`..`RN-003`, `RN-008`, `RN-009`) en `domain/` sin anotaciones Spring/JPA, probables con TDD puro.
- **Exactitud monetaria y temporal:** `BigDecimal` para dinero (nunca `double`/`float`) e `Instant` UTC (nunca `LocalDateTime`).
- **Higiene PCI-DSS y privacidad:** Jamás almacenar PAN/CVV; nunca enviar PII de `clientes`/`pedidos` a Spring AI ni al dataset ML (`RN-007`, `RN-009`).
- **Errores estandarizados:** `GlobalExceptionHandler` emite `application/problem+json` (RFC 9457) sin stacktraces.
