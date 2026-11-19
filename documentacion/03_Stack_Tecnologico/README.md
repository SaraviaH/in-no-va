# 03. Stack Tecnológico — Kotton Kids AI

> **Propósito:** Centralizar las tecnologías que estamos utilizando y las que implementaremos en **Frontend**, **Backend Java (con Spring AI y Checkout Híbrido)** y **Backend Python (ML)**, preparadas tanto para desarrollo reproducible en local (`dev`) como para **despliegue web en producción (`prod`)**.

---

## 1. Vista General del Ecosistema

```text
[ Frontend Web (React + Vite) ]
         │
         ▼  HTTPS/HTTP JSON (/api/v1/*)
[ Backend Java (Spring Boot + Spring AI + Pedidos/Pagos) ] ──► [ PostgreSQL (prod) / H2 (dev) ]
         │                        │                │
         │                        │                └──► [ Pasarela de Pago (Sandbox -> Real) ]
         │                        └──► (HTTPS + API Key en env) ──► [ Proveedor LLM Externo ]
         ▼  HTTP JSON interno (/ml/*)
[ Backend Python ML (FastAPI) ] ──► [ TF-IDF + SVM | Mean-Shift + DBSCAN ]
```

---

## 2. Frontend (Implementado en `codigo/in-no-va/`)

Verificado en `codigo/in-no-va/package.json`:

| Tecnología | Versión | Rol en el Proyecto | Estado |
| :--- | :---: | :--- | :---: |
| **React** | `^19.2.8` | Interfaz de tienda, catálogo, modales, asistente Paku y futuro modal de Checkout híbrido. | En uso |
| **TypeScript** | `~6.0.2` | Tipado estático de productos, categorías, acciones, pedidos y contratos de API. | En uso |
| **Vite** | `^8.3.0` | Servidor local con proxy `/api/v1` y compilación optimizada para despliegue web. | En uso |
| **Tailwind CSS** (`@tailwindcss/vite`) | `^4.3.3` | Diseño responsivo móvil y escritorio. | En uso |
| **Oxlint** | `^1.81.0` | Linter estático en frontend. | En uso |
| **Web Speech / Audio** | Nativa | Soporte de interacción por voz en Paku (`useVoiceAssistant.ts`). | En uso |

---

## 3. Backend Java Core (Planificado en `codigo/backend-java/`)

| Tecnología | Rol en el Proyecto | Estado |
| :--- | :--- | :---: |
| **Java 17 / 21 LTS** | Lenguaje base del core de negocio y transacciones. | Planificado (Fase 03) |
| **Spring Boot (Web + Validation)** | API REST (`/api/v1/*`), validación de DTOs, pedidos, pagos sandbox y cliente HTTP hacia Python ML. | Planificado (Fase 03) |
| **Spring AI** | Integración conversacional de Paku (`ChatClient`) consumiendo proveedor LLM externo vía API Key en variable de entorno, con *grounding* sobre catálogo real y *fallback*. | Planificado (Fase 03) |
| **Spring Data JPA + Flyway** | Persistencia relacional 3FN, control de concurrencia (`@Version`) y migraciones versionadas. | Planificado (Fase 03) |
| **PostgreSQL (prod) / H2 (dev)** | Base de datos relacional para catálogo, cotizaciones, clientes, pedidos y pagos. | Planificado (Fase 03) |

---

## 4. Backend Python — Machine Learning e IA (Planificado en `codigo/backend-ml/`)

Entorno local verificado en el equipo de desarrollo:

| Tecnología | Versión verificada | Rol en el Proyecto | Estado |
| :--- | :---: | :--- | :---: |
| **Python** | `3.12` | Lenguaje base para ciencia de datos, entrenamiento y servicio ML. | Disponible en local |
| **scikit-learn** | `1.9.0` | Preprocesamiento (`StandardScaler`, `TfidfVectorizer`), **SVM**, **Mean-Shift** y **DBSCAN**. | Disponible en local |
| **pandas** | `3.0.3` | Carga, limpieza y transformación del dataset textil. | Disponible en local |
| **numpy** | `2.5.1` | Operaciones numéricas y vectoriales. | Disponible en local |
| **matplotlib** | `3.11.1` | Gráficos comparativos de Mean-Shift vs. DBSCAN y matriz de confusión. | Disponible en local |
| **FastAPI** | `0.139.0` | API HTTP interna (`/ml/health`, `/ml/recommend`, `/ml/substitutes`). | Disponible en local |
| **Uvicorn** | `0.50.2` | Servidor ASGI para desarrollo y despliegue en contenedor. | Disponible en local |
