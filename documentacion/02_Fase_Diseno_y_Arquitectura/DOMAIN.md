# DOMAIN.md — Modelo de Dominio, Lenguaje Ubicuo y Reglas de Negocio

> **Fase del SDLC:** Fase 02 · Diseño y Arquitectura  
> **Propósito:** Fuente única de verdad semántica de **Kotton Kids AI** para todo el sistema (Catálogo, Paku con Spring AI + ML, Cotizaciones y Checkout Híbrido con Pedidos y Pagos).

---

## 1. Glosario y Lenguaje Ubicuo (Mapeo Exacto entre Capas)

| Término de Negocio | Definición | Frontend (`TypeScript`) | Backend Java (`Clases`) | Base de Datos (`Tablas / Columnas`) | Backend Python ML | Nombre en UI |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Tela** | Partida textil del catálogo con ficha técnica, stock y precio por metro lineal. | `Product` (`id`, `nombre`, `gramaje`, `precioReferencial`, ...) | `Tela` (`id`, `nombre`, `gramajeGm2`, `precioReferencial`, `stockMetros`) | `telas` (`id`, `gramaje_gm2`, `precio_referencial`, `stock_metros`, `version`) | Fila de `telas_dataset.csv` (`product_id`, `gramaje_gm2`, ...) | *"Tela / Muestrario"* |
| **Categoría Textil** | Familia principal de fibra (`algodon`, `lino`, `mezclas`, `seda`, `denim`, `punto`). | `Category` / `ProductCategoryId` | `Categoria` | `categorias` (`id`, `nombre`, `descripcion`) | `categoria_objetivo` | *"Fibras / Categorías"* |
| **Consulta y Respuesta Paku** | Consulta en texto/voz y respuesta redactada por Spring AI (o plantilla) con fichas reales y sustitutos. | `ChatMessage`, `AssistantResponse` | `ConsultaAsistente`, `RespuestaAsistente` (`LlmChatPort`) | ⚪ No persiste PII | `prompt` → `predicted_category`, `substitute_product_ids` | *"Conversar con Paku"* |
| **Tela Sustituta / Atípica** | Equivalente del mismo cluster (**Mean-Shift / DBSCAN**) o tela aislada (`ruido -1`). | `substitutes?: Product[]`, `isOutlier?: boolean` | `SustitutoRecomendado`, `esAtipica` | `telas.cluster_meanshift`, `telas.cluster_dbscan`, `telas.es_atipica` | `substitute_product_ids`, `is_outlier` | *"Alternativas similares / Tela especializada"* |
| **Acción Asistida** | Comando validado ejecutado en tienda (`filterProducts`, `openProduct`, `addToCart`, etc.). | `AssistantAction` | `AccionAsistidaDto` | ⚪ No persiste | `suggestedAction` | Botones en chat |
| **Cotización** | Solicitud comercial referencial enviada al asesor por WhatsApp. | `CartItem[]` (`kotton:cart:v1`) | `Cotizacion`, `CotizacionItem` | `cotizaciones`, `cotizacion_items` | ⚪ No aplica | *"Cotizar por WhatsApp"* |
| **Cliente** | Comprador que completa un pedido directo brindando datos mínimos de entrega con consentimiento. | `CheckoutCustomer` | `Cliente` | `clientes` (`id`, `nombre_completo`, `correo`, `telefono`, `consentimiento_datos`) | **Prohibido (cero PII en ML)** | *"Datos de entrega"* |
| **Pedido** | Orden de compra directa registrada en línea con código de seguimiento y descuento de stock. | `OrderResponse` (`codigoPedido`, `estado`, `total`) | `Pedido`, `PedidoItem` | `pedidos`, `pedido_items` | Solo patrones agregados anónimos (`RF-013`) | *"Compra directa / Comprobante"* |
| **Pago** | Resultado del cobro procesado vía `PaymentGatewayPort` (hoy Sandbox, extensible a pasarela real). | `PaymentSummary` (`metodoPago`, `estadoPago`, `referencia`) | `Pago` (`MetodoPago`, `EstadoPago`) | `pagos` (`id`, `pedido_id`, `metodo_pago`, `estado_pago`, `referencia_externa`, `monto`) | ⚪ No aplica | *"Pago y confirmación"* |

---

## 2. Convenciones de Nomenclatura entre Capas

- **Base de Datos (SQL):** `snake_case` plural para tablas (`telas`, `pedidos`, `pagos`) y `snake_case` para columnas (`precio_referencial`, `stock_metros`, `creado_en`).
- **Backend Python ML:** `snake_case` (PEP 8) y rutas `/ml/*`.
- **Backend Java (`/api/v1/*`) y Frontend (`TypeScript`):** Clases en `PascalCase` y DTOs JSON en `camelCase` compatibles 1:1 con `src/types/product.ts`.

---

## 3. Invariantes y Reglas de Negocio Puras (`RN-001` .. `RN-009`)

| Código | Regla de Negocio | Afirmación Verificable | Dónde se Protege y Prueba (TDD) |
| :---: | :--- | :--- | :--- |
| **RN-001** | **Integridad de Catálogo** | Toda tela consultada, recomendada, cotizada o comprada debe existir activa en `telas`. | `CatalogoService` (Java) + `validateAssistantAction()` (Front). |
| **RN-002** | **Límites de Cantidad** | Cada ítem de carrito, cotización o pedido debe tener cantidad entera entre `1` y `200` metros/unidades. | `CotizacionItem` / `PedidoItem` (Java) + `CHECK (1..200)` (BD) + `api.ts`. |
| **RN-003** | **Autoridad de Precios en Servidor** | Todo subtotal y total (de cotización o pedido) se calcula exclusivamente en Java con `BigDecimal` leyendo `telas.precio_referencial` desde BD. | `CotizacionService`, `PedidoService` (Java). |
| **RN-004** | **Separación Estricta Train / Test (*No Data Leakage*)** | Ninguna muestra de `Test` puede intervenir en `fit` de `TfidfVectorizer`, `StandardScaler` o **SVM**. | `train_supervised.py` (Python ML). |
| **RN-005** | **Paridad de Espacio en Clustering** | **Mean-Shift** y **DBSCAN** operan sobre la misma matriz física escalada sin `categoria_objetivo`. | `cluster_comparison.py` (Python ML). |
| **RN-006** | **Continuidad por Fallback** | Si falla Spring AI, Python ML o el backend en local, el sistema degrada controladamente sin bloquear catálogo ni WhatsApp. | `AsistenteOrquestadorService` (Java) + `api.ts` (Front). |
| **RN-007** | **Aislamiento de PII respecto a IA/ML** | Los datos personales de `clientes` y `pedidos` nunca salen hacia Spring AI ni hacia `telas_dataset.csv`; los análisis de demanda (`RF-013`) usan únicamente datos disociados (`tela_id`, `categoria`, `cantidad`, `fecha`). | `SpringAiChatAdapter`, exportación analítica y DDL. |
| **RN-008** | **Atomicidad de Stock e Idempotencia de Pedidos** | Al crear un pedido directo se verifica `stock_metros >= cantidad` con control de concurrencia optimista (`@Version`) y se protege contra envíos duplicados mediante `Idempotency-Key`. | `PedidoService` (Java) + `UNIQUE (idempotency_key)` + `CHECK (stock_metros >= 0)` (BD). |
| **RN-009** | **Cero Almacenamiento de Datos de Tarjeta (Higiene PCI-DSS)** | El sistema **jamás** persiste número completo de tarjeta (PAN), fecha de expiración ni CVV; `pagos` solo registra método, estado (`APROBADO_SIMULADO`/`RECHAZADO_SIMULADO`), referencia de pasarela y monto. | `SandboxPaymentAdapter` (Java) + esquema `pagos` (BD). |

---

## 4. Bounded Contexts (Contextos Delimitados)

```mermaid
flowchart LR
    subgraph BC1["Catálogo Textil (Java)"]
        T["Tela + Stock"]
        C["Categoria"]
    end

    subgraph BC2["Cierre Comercial Híbrido (Java)"]
        COT["Cotizacion (WhatsApp)"]
        PED["Pedido + Cliente"]
        PAG["Pago (PaymentGatewayPort)"]
    end

    subgraph BC3["Inteligencia Textil (Python ML + Spring AI)"]
        ML["Python: TF-IDF + SVM | Mean-Shift + DBSCAN"]
        AI["Java Spring AI: Redacción Grounded"]
    end

    subgraph BC4["Experiencia Web y Paku (Frontend)"]
        UI["Muestrario, Voz, Sprites y Checkout"]
    end

    BC4 --> BC1
    BC4 --> BC2
    BC2 -->|"Valida precios y descuenta stock"| BC1
    BC1 --> BC3
    BC2 -.->|"Demanda anónima (RF-013)"| BC3
```
