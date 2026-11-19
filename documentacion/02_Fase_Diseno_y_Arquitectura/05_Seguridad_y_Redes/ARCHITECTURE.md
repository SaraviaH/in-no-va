# ARCHITECTURE.md — Seguridad, Privacidad y Redes

> **Referencia a la Arquitectura Principal:** [`../ARCHITECTURE.md`](../ARCHITECTURE.md)  
> **Nombre Oficial de la Arquitectura:** **Arquitectura de Defensa en Profundidad por Zonas de Confianza (Aislamiento Privado de ML + Higiene PCI-DSS en Pagos Sandbox)**

---

## 1. Topología de Red y Fronteras de Confianza (Local `dev` y Despliegue `prod`)

```mermaid
flowchart LR
    subgraph Z1["Zona 1 — Cliente No Confiable (Navegador)"]
        FRONT["Frontend SPA (Vite dev / Hosting HTTPS prod)"]
    end

    subgraph Z2["Zona 2 — Frontera Pública Controlada"]
        JAVA["Backend Java Core (HTTPS en prod / :8080 en dev)"]
    end

    subgraph Z3["Zona 3 — Red Privada Interna"]
        PY["Backend Python ML (127.0.0.1:8000 / Red privada Docker)"]
        DB["Base de Datos (PostgreSQL prod / H2 dev)"]
    end

    subgraph Z4["Zona 4 — Servicios Externos (HTTPS)"]
        LLM["Proveedor LLM Externo (Spring AI + API Key en env)"]
        PAY["Pasarela Externa Futura (hoy Sandbox interno en Java)"]
    end

    FRONT -->|"HTTPS + CORS restringido al dominio del Frontend"| JAVA
    JAVA -->|"HTTP interno timeout 1200ms"| PY
    JAVA -->|"JDBC parametrizado (JPA)"| DB
    JAVA -.->|"HTTPS + SPRING_AI_API_KEY (cero PII)"| LLM
    JAVA -.->|"Adaptador futuro PaymentGatewayPort"| PAY
```

---

## 2. Matriz de Amenazas, Controles y Pruebas Previstas

| Activo / Frontera | Amenaza y Consecuencia | Control Diseñado | Ubicación | Prueba Prevista |
| :--- | :--- | :--- | :--- | :--- |
| **Pedidos y Pagos (`POST /api/v1/orders`)** | Manipulación de precios, sobreventa por compras concurrentes o almacenamiento accidental de datos de tarjeta. | Recalcular totales en Java con `BigDecimal` desde BD (`RN-003`), bloqueo optimista `@Version` en `telas.stock_metros` (`RN-008`), `Idempotency-Key` único y **cero almacenamiento de PAN/CVV** (`RN-009`). | Java (`PedidoService`, `SandboxPaymentAdapter`) + BD | Enviar precio alterado, cantidad > stock o 2 compras simultáneas y verificar `409 Conflict`; auditar tabla `pagos` sin campos de tarjeta. |
| **Datos Personales (`clientes`, `pedidos`)** | Exposición de PII en logs, hacia Spring AI o hacia el dataset Python ML. | Solicitar solo datos mínimos con `consentimiento_datos = true`; aislar `clientes` de `SpringAiChatAdapter` y de `telas_dataset.csv` (`RN-007`); exportar demanda solo agregada/anónima (`RF-013`). | Java + BD + Python ML | Auditar payload hacia Spring AI, CSV y logs verificando 0 PII. |
| **Acciones UI de Paku** | Inyección de acciones fuera de catálogo o borrado silencioso del carrito. | Lista blanca en `validateAssistantAction()` y `requiresConfirmation: true` en `clearCart`. | Frontend (`api.ts`) | Tests unitarios con acciones maliciosas rechazadas al 100%. |
| **Inferencia ML (`prompt`)** | Payloads enormes que saturen `TfidfVectorizer`/SVM. | Límite estricto `3..500` caracteres en Java DTO y Pydantic + timeout `1200 ms`. | Java + Python ML | Enviar 10 000 caracteres → `400/422` inmediato. |
| **API Key de Spring AI** | Filtración de la llave en Git o en el bundle de Frontend; caída por cuota agotada. | `SPRING_AI_API_KEY` exclusivamente en variables de entorno del servidor Java (nunca en Frontend ni en Git); degradación automática a `ml-svm` si falta llave o falla cuota. | Java (`SpringAiChatAdapter`) | Arrancar sin API Key y comprobar respuesta `source: "ml-svm"`. |
| **Consulta de Comprobante (`GET /api/v1/orders/{codigo}`)** | Enumeración de pedidos de otros clientes por ID secuencial. | Usar `codigoPedido` no trivial con sufijo aleatorio (`PED-2026-A8F3`) y devolver en consulta pública solo estado, ítems y total (sin exponer correo ni dirección completa). | Java (`PedidoController`) | Consultar comprobante y verificar minimización de datos personales. |

---

## 3. Política de Transporte y Riesgos Residuales

- **Transporte en despliegue (`prod`):** HTTPS obligatorio (TLS) en Frontend y Backend Java; tráfico Java ↔ Python ML y Java ↔ PostgreSQL confinado a red privada.
- **Riesgo residual:** Sin cuentas de usuario en este incremento, la consulta de estado por código se protege evitando IDs secuenciales y ocultando PII en el resumen público. Un futuro panel administrador exigirá JWT + RBAC (`ROLE_ADMIN`) validado en servidor.
