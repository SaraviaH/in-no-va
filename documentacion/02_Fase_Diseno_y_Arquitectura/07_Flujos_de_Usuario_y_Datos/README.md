# 07. Flujos de Usuario y Flujos de Datos — Kotton Kids AI

> **Fase del SDLC:** Fase 02 · Diseño y Arquitectura  
> **Enlace a la Arquitectura Principal:** [`../ARCHITECTURE.md`](../ARCHITECTURE.md)

---

## 1. Objetivo

Documentar visualmente y paso a paso tanto **lo que vive el usuario** en la tienda (**Flujos de Usuario**) como **cómo viajan, se transforman, validan y persisten los datos** entre el Frontend, el Backend Java (con **Spring AI**), el Proveedor LLM externo, el Backend Python ML y la Base de Datos (**Flujos de Datos**).

---

## 2. Documentos de esta Carpeta

| Archivo | Qué documenta |
| :--- | :--- |
| [`FLUJOS_DE_USUARIO.md`](FLUJOS_DE_USUARIO.md) | Recorridos completos del cliente y del asesor: exploración del catálogo, conversación con Paku (texto y voz), sustitutos, carrito y cierre por WhatsApp. |
| [`FLUJOS_DE_DATOS.md`](FLUJOS_DE_DATOS.md) | Transformación y viaje de cada dato entre capas (Front → Java/Spring AI → LLM externo / Python ML → BD), límites de privacidad (cero PII), precisión y cadena de *fallback*. |

---

## 3. ¿Por qué Separar Flujos de Usuario y Flujos de Datos?

1. **Claridad UX vs. Ingeniería:** Los flujos de usuario validan que no existan callejones sin salida ni pantallas confusas; los flujos de datos auditan dónde se calcula cada monto, qué viaja a una API externa (Spring AI) y dónde se aplican las invariantes `RN-001`..`RN-007`.
2. **Trazabilidad en pruebas (Fase 04):** Cada rama de decisión en ambos diagramas se convierte directamente en un escenario de prueba (camino feliz, sin stock, tela atípica, sin API Key de LLM, caída de Python ML).

---

## 4. Buenas Prácticas Aplicadas

- **Sin datos sensibles hacia terceros:** Al consumir una API LLM externa vía Spring AI, solo se envía la consulta textil y fichas públicas del catálogo, nunca datos personales.
- **Autoridad del catálogo en servidor:** Spring AI redacta la conversación natural, pero las telas, precios y acciones permitidas se validan siempre contra BD (Java) y `validateAssistantAction()` (Frontend).
- **Resiliencia Local-First:** Todo flujo de usuario contempla degradación controlada si no hay API Key o si cae el servicio ML.
