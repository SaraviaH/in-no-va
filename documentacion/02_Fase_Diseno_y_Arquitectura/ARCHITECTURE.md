# ARCHITECTURE.md — Arquitectura Principal (Marco Rector de Kotton Kids AI)

> **Fase del SDLC:** Fase 02 · Diseño y Arquitectura  
> **Nombre de la Arquitectura Macro del Sistema:** **Arquitectura Desacoplada en 3 Capas de Servicio (Frontend SPA + Backend Core Java + Microservicio Analítico Python ML) — Reproducible en Local (`dev`) y Lista para Despliegue Web (`prod`)**  
> **Propósito:** Actuar como el **índice rector** que conecta las arquitecturas independientes de cada área sin mezclar sus detalles internos.

---

## 1. Índice de Arquitecturas Especializadas por Área

| Área | Archivo de Arquitectura | Nombre Oficial de la Arquitectura | Estado |
| :--- | :--- | :--- | :---: |
| **01. Backend Java Core** | [`01_Backend_Java/ARCHITECTURE.md`](01_Backend_Java/ARCHITECTURE.md) | **Arquitectura Hexagonal (Puertos y Adaptadores) sobre Monolito Modular** | Propuesta Fase 02 |
| **02. Backend Python ML** | [`02_Backend_Python_ML/ARCHITECTURE.md`](02_Backend_Python_ML/ARCHITECTURE.md) | **Arquitectura de Pipeline Analítico Offline + Servicio de Inferencia Stateless** | Propuesta Fase 02 |
| **03. Frontend Web** | [`03_Frontend/ARCHITECTURE.md`](03_Frontend/ARCHITECTURE.md) | **Arquitectura SPA Modular con Atomic Design + Fachada de Servicios (`api.ts`)** | Extraída de código real + Checkout híbrido |
| **04. Base de Datos** | [`04_Base_de_Datos/ARCHITECTURE.md`](04_Base_de_Datos/ARCHITECTURE.md) | **Arquitectura de Persistencia Relacional 3FN + Almacén de Artefactos ML** | Propuesta Fase 02 |
| **05. Seguridad y Redes** | [`05_Seguridad_y_Redes/ARCHITECTURE.md`](05_Seguridad_y_Redes/ARCHITECTURE.md) | **Arquitectura de Defensa en Profundidad por Zonas de Confianza** | Propuesta Fase 02 |
| **06. Integración y APIs** | [`06_Integracion_y_APIs/ARCHITECTURE.md`](06_Integracion_y_APIs/ARCHITECTURE.md) | **Arquitectura REST Contract-First Síncrona con Cadena de Fallback** | Propuesta Fase 02 |
| **07. Flujos de Usuario y Datos** | [`07_Flujos_de_Usuario_y_Datos/README.md`](07_Flujos_de_Usuario_y_Datos/README.md) | **Recorridos UX (Cierre Híbrido) + Trazabilidad de Datos (Spring AI + ML + Pedidos)** | Propuesta Fase 02 |

---

## 2. Vista Macro C4 (Contexto y Contenedores)

### 2.1 Nivel 1 — Contexto del Sistema
```mermaid
flowchart LR
    CLI["Cliente / Confeccionista"] -->|"Explora catálogo, consulta Paku, compra en línea o cotiza"| SYS["Kotton Kids AI (Web Desplegable)"]
    ASE["Asesor Comercial (Gamarra)"] -->|"Recibe cotizaciones mayoristas y supervisa pedidos"| WA["WhatsApp Business"]
    SYS -->|"Cierre asistido (opción cotización)"| WA
    SYS -->|"Cierre directo (opción checkout)"| PAY["Pasarela de Pago (Sandbox hoy / Culqi o MercadoPago mañana)"]
    SYS -.->|"Redacción conversacional (opcional)"| LLM["Proveedor LLM Externo (Spring AI)"]
```

### 2.2 Nivel 2 — Contenedores (2 Backends Separados + Frontend + BD + Spring AI)
```mermaid
flowchart TD
    FRONT["03. Frontend SPA (codigo/in-no-va) — Atomic Design + Checkout Híbrido"]
    JAVA["01. Backend Java Core (codigo/backend-java) — Hexagonal (Spring Boot + Spring AI + Pedidos)"]
    DB["04. Base de Datos Relacional — PostgreSQL en despliegue / H2 en dev (3FN + Flyway)"]
    PY["02. Backend Python ML (codigo/backend-ml) — FastAPI (TF-IDF, SVM, Mean-Shift, DBSCAN)"]
    LLM["Proveedor LLM Externo — Consumido vía Spring AI (API Key en env)"]
    PAY["Adaptador de Pagos — SandboxPaymentAdapter (intercambiable por pasarela real)"]

    FRONT -->|"HTTPS/HTTP JSON /api/v1/*"| JAVA
    JAVA -->|"JDBC / JPA (ACID)"| DB
    JAVA -->|"HTTP JSON en red privada /ml/*"| PY
    JAVA -.->|"HTTPS + API Key en env (fallback local si falta)"| LLM
    JAVA -->|"Puerto PaymentGatewayPort"| PAY
```

---

## 3. Principios SOLID y Patrones GoF Transversales

| Principio / Patrón | Aplicación en Kotton Kids AI | Área donde vive |
| :--- | :--- | :--- |
| **SRP** | Java gobierna negocio/pedidos/pagos/BD; Python gobierna exclusivamente ML; Frontend gobierna UI/voz/sprites. | `01_Backend_Java`, `02_Backend_Python_ML`, `03_Frontend` |
| **OCP + DIP** | `PaymentGatewayPort` y `LlmChatPort` permiten pasar de `SandboxPaymentAdapter` a Culqi/Mercado Pago o cambiar proveedor LLM sin modificar el dominio. | `01_Backend_Java` |
| **Facade (GoF)** | `src/services/api.ts` concentra todo el acceso a catálogo, Paku, pedidos y cotizaciones detrás de un solo objeto `api`. | `03_Frontend` |
| **Adapter (GoF)** | `MlHttpAdapter`, `SpringAiChatAdapter` y `SandboxPaymentAdapter` aíslan protocolos externos del dominio Java. | `01_Backend_Java` |
| **Strategy (GoF)** | Cadena de resolución en `api.ts` y Java: `spring-ai+ml-svm` → `ml-svm` → `java-fallback` → `local-fallback`. | `03_Frontend`, `06_Integracion_y_APIs` |
| **State / Command (GoF)** | Estados de pedido (`PENDIENTE`, `PAGADO_SIMULADO`, `CANCELADO`), estados de voz (`VoiceStatus`) y acciones `AssistantAction`. | `01_Backend_Java`, `03_Frontend` |

---

## 4. Entornos: Desarrollo Reproducible (`dev`) y Despliegue (`prod`)

El sistema se diseña para **desplegarse en la web** manteniendo desarrollo reproducible en local:
- **Entorno `dev` (local):** Vite (`:5173` con proxy `/api/v1`), Spring Boot (`:8080`, H2/PostgreSQL local), FastAPI (`127.0.0.1:8000`) y variables de entorno locales.
- **Entorno `prod` (despliegue):** Frontend estático (CDN / hosting web con `VITE_API_BASE_URL` vía HTTPS), Backend Java y Backend Python ML desplegados como contenedores independientes en red privada (solo Java expuesto por HTTPS) conectados a **PostgreSQL** administrado y variables de entorno secretas en el proveedor de despliegue.
