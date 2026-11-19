# AUDITORIA_COHERENCIA_FASE1_A_FASE2.md — Quality Gate de Diseño

> **Fase del SDLC:** Transición entre Fase 02 (Diseño y Arquitectura) y Fase 03 (Construcción)  
> **Propósito:** Auditar trazabilidad bidireccional al 100% entre Fase 01 (`RF-001`..`RF-013`, `RNF-001`..`RNF-006`) y las 7 áreas independientes de Fase 02 (cierre híbrido: Compra Directa Sandbox + Cotización WhatsApp, listo para desarrollo local y despliegue web).

---

## 1. Matriz Bidireccional de Trazabilidad y Coherencia

| ID (Fase 1) | Requisito | `01_Backend_Java` (Hexagonal) | `02_Backend_Python_ML` | `04_Base_de_Datos` (3FN + ML) | `03_Frontend` (SPA) | Regla (`DOMAIN.md`) | Estado |
| :---: | :--- | :--- | :--- | :--- | :--- | :---: | :---: |
| **RF-001** | Exploración y filtrado del catálogo | `GET /api/v1/categories`, `GET /api/v1/products` | ⚪ No aplica | `categorias`, `telas` + índices | `Header`, `CategoriesSection`, `FeaturedProducts` | `RN-001` | 🟢 CUBIERTO |
| **RF-002** | Consulta de ficha técnica textil | `GET /api/v1/products/{id}` | ⚪ No aplica | `telas`, `tela_usos`, `tela_caracteristicas`, `tela_imagenes` | `ProductCard`, `ProductDetail`, `Modal` | `RN-001`, `RN-003` | 🟢 CUBIERTO |
| **RF-003** | Asesoría inteligente por texto | `POST /api/v1/assistant/query` (`AsistenteOrquestador` + **Spring AI**) | `POST /ml/recommend` (TF-IDF + SVM) | `telas_dataset.csv`, `svm_pipeline.joblib` | `AiBubble` → `api.queryAssistant()` | `RN-001`, `RN-006` | 🟢 CUBIERTO |
| **RF-004** | Asesoría inteligente por voz | Reutiliza `POST /api/v1/assistant/query` | Reutiliza `POST /ml/recommend` | ⚪ No aplica | `useVoiceAssistant.ts`, `PakuVoiceCallModal` | `RN-006` | 🟢 CUBIERTO |
| **RF-005** | Navegación asistida en la tienda | Construye `actions[]` con IDs reales | Sugiere intención/categoría | `telas`, `categorias` | `validateAssistantAction()` + `App.tsx` | `RN-001`, `RN-002` | 🟢 CUBIERTO |
| **RF-006** | Recomendación de telas sustitutas | Cruza `substitute_product_ids` con BD | `POST /ml/substitutes` (Mean-Shift + DBSCAN) | `telas.cluster_*`, `clustering_artifacts.joblib` | `PakuProductDeck` / tarjetas en chat | `RN-005` | 🟢 CUBIERTO |
| **RF-007** | Gestión del carrito de telas | Validación `1..200` | ⚪ No aplica | `cotizacion_items`, `pedido_items` (`CHECK 1..200`) | `CartProvider` (`kotton:cart:v1`), `CartDrawer` | `RN-002`, `RN-003` | 🟢 CUBIERTO |
| **RF-008** | Envío de cotización al asesor | `POST /api/v1/quotations` (`BigDecimal` + `whatsappSummary`) | ⚪ No aplica | `cotizaciones`, `cotizacion_items` | Botón WhatsApp en `CartDrawer` | `RN-003` | 🟢 CUBIERTO |
| **RF-009** | Clasificación supervisada evaluada | `MlHttpAdapter` consume predicción | `train_supervised.py` (TF-IDF + SVM, 80/20) | `telas_dataset.csv`, `metrics.json` | Consume vía `api.ts` | `RN-004` | 🟢 CUBIERTO |
| **RF-010** | Agrupamiento y telas atípicas | Expone `isOutlier` y sustitutos | `cluster_comparison.py` (Mean-Shift + DBSCAN) | `telas_dataset.csv`, `mean_shift_vs_dbscan.png` | Aviso tela especializada / alternativas | `RN-005` | 🟢 CUBIERTO |
| **RF-011** | Compra directa y registro de pedido | `POST /api/v1/orders`, `GET /api/v1/orders/{codigo}` (`PedidoService`) | ⚪ No aplica | `clientes`, `pedidos`, `pedido_items`, `telas.stock_metros` (`@Version`) | Botón *Comprar ahora* + `CheckoutModal.tsx` | `RN-002`, `RN-003`, `RN-008` | 🟢 CUBIERTO |
| **RF-012** | Procesamiento de pago (modo pruebas) | `PaymentGatewayPort` + `SandboxPaymentAdapter` | ⚪ No aplica | `pagos` (`metodo_pago`, `estado_pago`, cero PAN/CVV) | Selector Tarjeta/Yape Sandbox + Comprobante | `RN-008`, `RN-009` | 🟢 CUBIERTO |
| **RF-013** | Recolección disociada de demanda | Consulta agregada sin PII | Alimenta futuras iteraciones de dataset | `vw_demanda_telas_anonima` (sin `clientes`) | ⚪ No aplica | `RN-007` | 🟢 CUBIERTO |
| **RNF-001** | Usabilidad y diseño adaptable | ⚪ No aplica | ⚪ No aplica | ⚪ No aplica | Tailwind 4 responsive + tokens `theme.ts` | — | 🟢 CUBIERTO |
| **RNF-002** | Tiempo de respuesta ágil | Timeouts controlados (`1200 ms` ML) | Modelos `.joblib` cargados en `lifespan` | Índices BD + `.joblib` | Timeout + fallback en `api.ts` | `RN-006` | 🟢 CUBIERTO |
| **RNF-003** | Disponibilidad y continuidad | `java-fallback` y plantilla sin API Key | `GET /ml/health` (`503` honesto) | `products.ts` como respaldo | `local-fallback` automático en `api.ts` | `RN-006` | 🟢 CUBIERTO |
| **RNF-004** | Privacidad y seguridad de datos | Cero PII a Spring AI; cero PAN/CVV | Dataset libre de PII | PII aislada en `clientes`; `pagos` sin PAN/CVV | Consentimiento explícito en Checkout | `RN-007`, `RN-009` | 🟢 CUBIERTO |
| **RNF-005** | Transparencia comercial | Etiqueta `PAGADO_SIMULADO` / `PENDIENTE_ASESOR` | Reporta `confidence` e `is_outlier` | Estados explícitos en `pedidos`/`pagos` | Avisos de Sandbox y precios referenciales | `RN-003` | 🟢 CUBIERTO |
| **RNF-006** | Confiabilidad analítica (Sin Leakage) | ⚪ No aplica | Split 80/20 previo a `fit`, `random_state=42` | Train/Test aislados | ⚪ No aplica | `RN-004` | 🟢 CUBIERTO |

---

## 2. Checklist de Cierre de Fase 02 (Definition of Done)

- [x] `ARCHITECTURE.md` rector + **7 áreas independientes** listas tanto para desarrollo local (`dev`) como para despliegue web (`prod`).
- [x] Cierre comercial híbrido (**Compra Directa Sandbox + Cotización WhatsApp**) integrado en Fase 01, `DOMAIN.md`, Java (`PaymentGatewayPort`), BD 3FN (`clientes`, `pedidos`, `pedido_items`, `pagos`), Seguridad, OpenAPI 3.1 y Flujos.
- [x] **Spring AI** integrado bajo `LlmChatPort` con *grounding* estricto, `SPRING_AI_API_KEY` en env y cadena de 4 niveles de *fallback*.
- [x] 13/13 `RF` y 6/6 `RNF` trazados al 100% sin requisitos huérfanos ni features fantasma.
- [ ] **Veredicto del Usuario / Product Owner** para iniciar **Fase 03 (Construcción)**.
