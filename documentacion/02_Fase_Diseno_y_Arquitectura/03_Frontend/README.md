# 03. Frontend Web (`codigo/in-no-va/`)

> **Fase del SDLC:** Fase 02 · Diseño y Arquitectura  
> **Estado:** **Ya implementado** en `codigo/in-no-va/`.  
> **Arquitectura oficial de esta área:** Ver [`ARCHITECTURE.md`](ARCHITECTURE.md) (*Arquitectura SPA Modular con Atomic Design + Fachada de Servicios*) · **Plan de cambios:** [`CHECKLIST_CAMBIOS_FRONTEND.md`](CHECKLIST_CAMBIOS_FRONTEND.md) · Enlace a la [Arquitectura Principal](../ARCHITECTURE.md).

---

## 1. Objetivo

Brindar a los clientes y confeccionistas de **Kotton Kids** una tienda web clara, rápida, responsiva y desplegable donde puedan explorar el muestrario textil, consultar fichas técnicas detalladas, interactuar por texto o voz con el asistente animado **Paku**, recibir sugerencias de telas o sustitutos y cerrar su compra mediante un **flujo híbrido**: compra directa en línea (checkout sandbox + comprobante) o cotización por WhatsApp.

---

## 2. ¿Por qué esta Arquitectura en el Frontend?

1. **Desacoplamiento total entre UI y Backend:** Centralizar el acceso a datos en `src/services/api.ts` permite que la aplicación ya funcione hoy de manera autónoma y pueda conectarse al Backend Java (`/api/v1/*`) en Fase 03 sin reescribir ningún componente React.
2. **Coherencia visual y reutilización:** Organizar los controles bajo principios de **Atomic Design** junto con tokens semánticos en `src/config/theme.ts` evita duplicación de estilos y mantiene identidad de atelier textil con contraste WCAG AAA.
3. **Resiliencia en local y offline (`RN-006`):** El carrito persiste en `localStorage` (`kotton:cart:v1`) y `api.ts` conserva el motor heurístico local como respaldo automático si los backends están apagados.

---

## 3. ¿Cómo está Implementado? (Extraído de `codigo/in-no-va/`)

- **Stack real:** React `19.2`, TypeScript `~6.0`, Vite `8.3`, Tailwind CSS `4.3` y Oxlint `1.81`.
- **Composición raíz (`src/main.tsx`):** `StrictMode` → `CartProvider` → `ToastProvider` → `App`.
- **Orquestación (`src/App.tsx`):** Coordina las 8 secciones de página (`IntersectionObserver`), filtros de catálogo, modal de ficha técnica, `CartDrawer` y acciones de `AiBubble`.
- **Submódulo de mascota Paku (`src/components/paku/`):** Renderizado Canvas 2D con 3 spritesheets (`tela-floral-gestos.png`, `tela-floral-conversacion.png`, `tela-floral-caminar.png`), desplazamiento autónomo (`usePakuRoaming.ts`), tarjetas en chat (`PakuProductDeck.tsx`) y llamada por voz (`PakuVoiceCallModal.tsx` + `useVoiceAssistant.ts`).

---

## 4. Buenas Prácticas Aplicadas

- **Validación defensiva en cliente:** Toda acción de UI sugerida por el asistente pasa por `validateAssistantAction()` (lista blanca de secciones, categorías, productos y cantidades `1..200`).
- **Accesibilidad:** Uso de `aria-label`, `aria-expanded`, `aria-haspopup="dialog"`, `aria-live="polite"`, foco visible (`focus-visible:outline-[#8E3E27]`), respeto de `prefers-reduced-motion` en animaciones Canvas y limpieza fonética para TTS (`g/m²`, `S/`).
- **Tipado estricto:** Contratos unificados en `src/types/product.ts` (`Product`, `Category`, `CartItem`, `AssistantAction`, `ChatMessage`) con `tsc -b` en cada build.
