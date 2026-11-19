# ARCHITECTURE.md — Frontend Web (Extraída del Código Real `codigo/in-no-va/`)

> **Referencia a la Arquitectura Principal:** [`../ARCHITECTURE.md`](../ARCHITECTURE.md)  
> **Nombre Oficial de la Arquitectura:** **Arquitectura SPA Modular con Atomic Design + Fachada de Servicios (`api.ts`) + Estado Reactivo (Context API)**  
> **Ubicación real verificada:** `codigo/in-no-va/`

---

## 1. Mapa Real de Módulos Extraído del Repositorio

```text
codigo/in-no-va/src/
├── main.tsx                     # Raíz: StrictMode > CartProvider > ToastProvider > App
├── App.tsx                      # Orquestador SPA, IntersectionObserver y ejecutor de AssistantAction
├── config/
│   ├── site.ts                  # Marca, contacto Gamarra, navegación, textos y plantillas WhatsApp
│   └── theme.ts                 # Tokens de diseño (paleta, radios, sombras, espaciado, fuentes)
├── types/
│   ├── product.ts               # Product, Category, CartItem, AssistantAction, AssistantNavigationContext, ChatMessage
│   └── image.ts                 # Tipado de recursos multimedia y fallback
├── data/
│   ├── categories.ts            # 6 categorías reales: algodon, lino, mezclas, seda, denim, punto
│   └── products.ts              # 8 telas reales (p-01..p-08) con gramaje, elasticidad, tejido y usos
├── hooks/
│   ├── useCart.tsx              # Estado global del carrito + localStorage ("kotton:cart:v1")
│   ├── useToast.tsx             # Notificaciones accesibles (aria-live="polite", 2800 ms)
│   └── useVoiceAssistant.ts     # Web Speech API (STT + TTS) con máquina de estados VoiceStatus
├── services/
│   └── api.ts                   # Fachada única (api), validateAssistantAction() y motor local (893 líneas)
├── components/
│   ├── Button.tsx, Badge.tsx, Icons.tsx, QuantitySelector.tsx    # Átomos
│   ├── CategoryCard.tsx, ProductCard.tsx, Modal.tsx              # Moléculas
│   ├── Header.tsx, Footer.tsx, CartDrawer.tsx, ProductDetail.tsx # Organismos de tienda
│   ├── AiBubble.tsx                                              # Organismo principal de chat
│   ├── paku/                                                     # Submódulo encapsulado de Paku
│   │   ├── PakuSprite.tsx       # Canvas 2D con prefers-reduced-motion
│   │   ├── pakuSprites.ts       # Atlas de 3 hojas PNG y definición de POSES
│   │   ├── usePakuRoaming.ts    # Recorrido autónomo del lanzador
│   │   ├── PakuProductDeck.tsx  # Tarjetas de telas dentro del chat
│   │   └── PakuVoiceCallModal.tsx # Modal de llamada por voz interactiva
│   └── sections/                # 8 secciones: Hero, CategoriesSection, FeaturedProducts,
│                                # AiSection, HowItWorks, About, Benefits, Contact
├── utils/image.ts               # Resolución segura de imágenes
└── styles/globals.css           # Tailwind CSS 4 + animaciones
```

---

## 2. Inventario Atomic Design Real

| Nivel | Piezas Reales en `src/components/` | Responsabilidad |
| :--- | :--- | :--- |
| **Átomos** | `Button.tsx`, `Badge.tsx`, `Icons.tsx`, `QuantitySelector.tsx` | Controles base accesibles, etiquetas de estado, iconografía SVG y selector numérico de metraje. |
| **Moléculas** | `CategoryCard.tsx`, `ProductCard.tsx`, `Modal.tsx`, `PakuSprite.tsx` | Tarjetas de categoría y tela, contenedor modal y renderizado Canvas 2D de la mascota. |
| **Organismos** | `Header.tsx`, `Footer.tsx`, `CartDrawer.tsx`, `ProductDetail.tsx`, `AiBubble.tsx`, `PakuProductDeck.tsx`, `PakuVoiceCallModal.tsx`, `sections/*` | Flujos completos de navegación, ficha técnica, cotizador WhatsApp, chat y llamada por voz. |
| **Plantilla / Página** | `App.tsx` + `main.tsx` | Composición editorial continua con seguimiento de sección activa (`IntersectionObserver`) y overlays flotantes. |

---

## 3. Tokens de Diseño Extraídos (`src/config/theme.ts`)

| Token | Valor Real | Uso Semántico |
| :--- | :---: | :--- |
| `colors.primary` / `primaryHover` | `#8E3E27` / `#74311E` | Arcilla mineral para CTAs, foco de teclado y énfasis. |
| `colors.secondary` / `teal` | `#1C332D` / `#24423B` | Ciprés botánico para encabezados y etiquetas técnicas. |
| `colors.background` / `surface` / `surfaceAlt` | `#FAF8F5` / `#FFFFFF` / `#F3EFEA` | Lienzo marfil y blanco puro para fidelidad cromática textil. |
| `colors.text` / `textSecondary` | `#171614` / `#5C5852` | Contraste WCAG AAA y metadatos legibles. |
| `fonts.heading` / `fonts.body` | `Fraunces` / `Plus Jakarta Sans` | Jerarquía editorial + cifras tabulares (`tabular-nums`). |

---

## 4. Propiedad del Estado y Flujo de Integración

```mermaid
flowchart TD
    LS["localStorage (kotton:cart:v1)"] <--> CART["CartProvider (items, count, totalUnits, total, whatsappLink)"]
    APP["App.tsx (filter, searchQuery, selected, cartOpen, aiOpen, currentSection, pakuReaction)"]
    CART --> APP
    APP --> SEC["Secciones y Modales"]
    APP --> AI["AiBubble.tsx (messages, isCallOpen)"]
    AI --> VOICE["useVoiceAssistant (STT / TTS)"]
    AI --> PAKU["usePakuRoaming + PakuSprite"]
    AI -->|"queryAssistant(prompt, context)"| API["Fachada src/services/api.ts"]
    API -->|"1. Proxy Vite /api/v1/* (timeout 1500ms)"| JAVA["Backend Java (:8080) -> Python ML (:8000)"]
    API -->|"2. Fallback offline automático (RN-006)"| LOCAL["Motor heurístico local + products.ts"]
    API -->|"Filtro lista blanca validateAssistantAction()"| APP
```

---

## 5. Plan Mínimo de Conexión al Backend y Checkout Híbrido en Fase 03

1. Configurar proxy `/api/v1` → `http://127.0.0.1:8080` en `codigo/in-no-va/vite.config.ts` (y variable `VITE_API_BASE_URL` para despliegue web en producción).
2. Extender `src/services/api.ts` para consumir `GET /api/v1/products`, `GET /api/v1/categories`, `POST /api/v1/assistant/query`, `POST /api/v1/quotations` y `POST /api/v1/orders` con `AbortController` (`1500–3000 ms`) y *fallback* automático al catálogo/motor local si el backend está apagado.
3. En `CartDrawer.tsx`, habilitar el **cierre híbrido** con dos acciones claras:
   - **"Comprar ahora (Pedido directo)"**: abre un modal de Checkout (`CheckoutModal.tsx`) con datos mínimos de entrega, checkbox de consentimiento, selección de pago Sandbox (Tarjeta de prueba o Yape/Plin QR simulado) y vista de comprobante (`PED-XXXX`).
   - **"Cotizar por WhatsApp"**: conserva el flujo actual para pedidos mayoristas o consulta directa con asesor.
4. Mantener `validateAssistantAction()` como filtro obligatorio antes de ejecutar cualquier `AssistantAction` recibida del servidor.
