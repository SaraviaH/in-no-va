# Checklist de Cambios a Implementar en Frontend (`codigo/in-no-va/`)

> **Alcance:** Únicamente cambios en el **Frontend** (`React + TypeScript + Vite + Tailwind CSS`) para conectar el Backend Java (`/api/v1/*`), mostrar resultados de ML/Spring AI en Paku y habilitar el **cierre híbrido** (*Compra Directa Sandbox* + *Cotización por WhatsApp*).

---

## 1. Configuración y Entorno (`dev` y despliegue `prod`)
- [x] Agregar proxy `/api/v1` → `http://127.0.0.1:8080` en `codigo/in-no-va/vite.config.ts`.
- [x] Crear `.env.example` con `VITE_API_BASE_URL` y `VITE_ENABLE_MOCK_FALLBACK`.

## 2. Tipos y Contratos TypeScript (`src/types/product.ts`)
- [x] Extender `ChatMessage` con campos opcionales: `substitutes?: Product[]`, `isOutlier?: boolean`, `confidence?: number` y `source?: AssistantSource`.
- [x] Agregar tipos de cierre híbrido alineados a `openapi.yaml`: `CheckoutCustomer`, `PaymentMethod`, `CreateOrderRequest`, `OrderResponse`, `QuotationResponse` y `ProblemDetails` (RFC 9457).

## 3. Capa Única de Servicios, HTTP y Mock Desacoplado (`src/services/`)
- [x] Crear `src/services/httpClient.ts` con `VITE_API_BASE_URL`, `AbortController`, parser de errores **RFC 9457** (`ApiProblemError`) y `generateIdempotencyKey()`.
- [x] Crear `src/services/mockBackend.ts` con clusters simulados (Mean-Shift/DBSCAN + telas atípicas `p-04` y `p-05`), stock simulado en `localStorage`, cotizaciones (`COT-XXXX`), pedidos (`PED-XXXX`), idempotencia y consulta sin PII.
- [x] Conectar `api.getProducts()`, `api.getCategories()`, `api.getProductById()` y `api.queryAssistant()` a `/api/v1/*` manteniendo *fallback* automático al motor local y preservando `validateAssistantAction()`.
- [x] Agregar `api.createQuotation()`, `api.createOrder()`, `api.getOrderByCode()` y `api.buildWhatsAppLinkFromSummary()` sin tragar errores de negocio (`400`/`402`/`404`/`409`).

## 4. Mejoras en Paku (`src/components/AiBubble.tsx`)
- [x] Renderizar sección de **Alternativas equivalentes en el mismo grupo textil** cuando `message.substitutes?.length > 0` con botones *Ver* y *+ Carrito*.
- [x] Mostrar aviso claro de **Tela especializada (perfil único)** cuando `message.isOutlier === true`.
- [x] Mantener compatibilidad intacta con `PakuVoiceCallModal.tsx`, `useVoiceAssistant.ts` y `PakuSprite.tsx`.

## 5. Cierre Híbrido en Carrito y Checkout (`CartDrawer.tsx` + nuevos modales)
- [x] Actualizar `src/components/CartDrawer.tsx` con dos botones claros: **Comprar ahora (Checkout Sandbox)** y **Cotizar por WhatsApp con asesor**, más enlace para consultar estado de pedido.
- [x] Crear `src/components/CheckoutModal.tsx` con datos mínimos de entrega, checkbox obligatorio `consentimientoDatos`, selector de pago Sandbox (Tarjeta / Yape-Plin sin PAN/CVV), toggle de escenario *Aprobar / Simular rechazo* y manejo de errores RFC 9457 sin perder el carrito.
- [x] Crear `src/components/OrderReceiptModal.tsx` con comprobante `PED-XXXX`, referencia `SBX-...`, total oficial y botón copiar código.
- [x] Crear `src/components/OrderLookupModal.tsx` para consultar `GET /api/v1/orders/{codigoPedido}` sin exponer PII, conectado en `src/App.tsx`.

## 6. Verificación y Calidad Frontend
- [x] Ejecutar `npm.cmd run lint` (`oxlint`) con 0 errores y 0 warnings.
- [x] Ejecutar `npm.cmd run build` (`tsc -b && vite build`) con 0 errores de tipos ni bundling.
- [ ] Revisión visual manual en navegador (móvil y desktop) probando Paku (sustitutos y tela atípica), Checkout aprobado/rechazado/stock insuficiente y consulta de comprobante `PED-XXXX`.
