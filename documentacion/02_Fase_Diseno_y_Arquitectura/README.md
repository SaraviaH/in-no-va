# 02. Diseño y Arquitectura — Kotton Kids AI

> **Fase del SDLC:** Fase 02 · Diseño y Arquitectura  
> **Propósito:** Documentar la arquitectura completa de **Kotton Kids AI** con **separación estricta de áreas**: dos backends independientes (**Java Core** y **Python ML**), el **Frontend real extraído** de `codigo/in-no-va/`, la **Base de Datos** modelada bajo 3FN y precisión multi-stack, **Seguridad y Redes** y **Contratos de Integración**.

---

## 1. Documentos Rectores de Fase 02

| Documento | Propósito |
| :--- | :--- |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | **Arquitectura Principal (Rectora):** Mapa maestro que referencia a cada `ARCHITECTURE.md` especializado, vistas C4, principios SOLID y patrones GoF. |
| [`DOMAIN.md`](DOMAIN.md) | Lenguaje Ubicuo, equivalencias entre capas, invariantes `RN-001`..`RN-007` y Bounded Contexts. |
| [`TECH_STACK.md`](TECH_STACK.md) | Pila tecnológica congelada y ejecución Local-First. |
| [`AUDITORIA_COHERENCIA_FASE1_A_FASE2.md`](AUDITORIA_COHERENCIA_FASE1_A_FASE2.md) | Quality Gate bidireccional entre Fase 01 (`RF`/`RNF`) y las 6 áreas de diseño de Fase 02. |

---

## 2. Áreas de Diseño Independientes (`README.md` + `ARCHITECTURE.md` por área)

| # | Área | README (Objetivo, Cómo, Porqué, Buenas Prácticas) | ARCHITECTURE (Nombre oficial y diseño) |
| :-: | :--- | :--- | :--- |
| **01** | **Backend Java Core** | [`01_Backend_Java/README.md`](01_Backend_Java/README.md) | [`01_Backend_Java/ARCHITECTURE.md`](01_Backend_Java/ARCHITECTURE.md) — *Arquitectura Hexagonal (Puertos y Adaptadores) sobre Monolito Modular* |
| **02** | **Backend Python ML** | [`02_Backend_Python_ML/README.md`](02_Backend_Python_ML/README.md) | [`02_Backend_Python_ML/ARCHITECTURE.md`](02_Backend_Python_ML/ARCHITECTURE.md) — *Arquitectura de Pipeline Analítico Offline + Servicio de Inferencia Stateless* |
| **03** | **Frontend (Extraído del código real)** | [`03_Frontend/README.md`](03_Frontend/README.md) | [`03_Frontend/ARCHITECTURE.md`](03_Frontend/ARCHITECTURE.md) — *Arquitectura SPA Modular con Atomic Design + Fachada de Servicios (`api.ts`)* |
| **04** | **Base de Datos y Persistencia** | [`04_Base_de_Datos/README.md`](04_Base_de_Datos/README.md) | [`04_Base_de_Datos/ARCHITECTURE.md`](04_Base_de_Datos/ARCHITECTURE.md) — *Arquitectura de Persistencia Relacional 3FN + Almacén de Artefactos ML* |
| **05** | **Seguridad y Redes** | [`05_Seguridad_y_Redes/README.md`](05_Seguridad_y_Redes/README.md) | [`05_Seguridad_y_Redes/ARCHITECTURE.md`](05_Seguridad_y_Redes/ARCHITECTURE.md) — *Arquitectura de Defensa en Profundidad por Zonas de Confianza* |
| **06** | **Integración y APIs** | [`06_Integracion_y_APIs/README.md`](06_Integracion_y_APIs/README.md) | [`06_Integracion_y_APIs/ARCHITECTURE.md`](06_Integracion_y_APIs/ARCHITECTURE.md) · [`CONTRATOS_JSON.md`](06_Integracion_y_APIs/CONTRATOS_JSON.md) · [`openapi.yaml`](06_Integracion_y_APIs/openapi.yaml) |
| **07** | **Flujos de Usuario y Datos** | [`07_Flujos_de_Usuario_y_Datos/README.md`](07_Flujos_de_Usuario_y_Datos/README.md) | [`FLUJOS_DE_USUARIO.md`](07_Flujos_de_Usuario_y_Datos/FLUJOS_DE_USUARIO.md) · [`FLUJOS_DE_DATOS.md`](07_Flujos_de_Usuario_y_Datos/FLUJOS_DE_DATOS.md) *(incluye Spring AI + Python ML + Fallback)* |
