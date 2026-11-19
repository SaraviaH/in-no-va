# CONTRATOS_JSON.md — Contratos Congelados de API (Kotton Kids AI)

> **Fase del SDLC:** Fase 02 · Diseño y Arquitectura  
> **Especificación formal OpenAPI 3.1:** [`openapi.yaml`](openapi.yaml) · **Arquitectura:** [`ARCHITECTURE.md`](ARCHITECTURE.md).

---

## 1. Catálogo de Errores Unificado (RFC 9457)

```json
{
  "type": "https://kottonkids.pe/errors/stock-insuficiente",
  "title": "Stock insuficiente para completar el pedido",
  "status": 409,
  "detail": "La tela p-02 (Lino Natural Lavado) no cuenta con suficiente metraje disponible.",
  "instance": "/api/v1/orders"
}
```

| HTTP | Cuándo se devuelve | Regla |
| :---: | :--- | :---: |
| `400` | Cantidad fuera de `1..200`, `prompt` fuera de `3..500`, datos de cliente incompletos o sin consentimiento. | `RN-002`, `RN-007` |
| `402` | Pago simulado rechazado por `SandboxPaymentAdapter` (no descuenta stock). | `RF-012` |
| `404` | `productId`, `categoryId` o `codigoPedido` inexistente. | `RN-001` |
| `409` | Stock insuficiente, colisión concurrente (`@Version`) o `Idempotency-Key` reutilizado con distinto payload. | `RN-008` |
| `422` | Error de validación Pydantic en Backend Python ML. | Contrato ML |
| `503` | Servicio ML sin artefactos `.joblib` cargados (`models_loaded: false`). | `RNF-003` |

---

## 2. Backend Java (`/api/v1/*`) — Consumido por Frontend

### 2.1 `GET /api/v1/categories` y `GET /api/v1/products?category=&search=&featured=`
Devuelven `Category[]` y `Product[]` en `camelCase` compatibles 1:1 con `codigo/in-no-va/src/types/product.ts`.

### 2.2 `POST /api/v1/assistant/query`
```json
// Request
{ "prompt": "Busco tela fresca y suave para pijama de bebe", "activeProductId": null }

// Response (200 OK)
{
  "text": "Para pijama de bebé te recomiendo Algodón Premium Pima (160 g/m², hipoalergénico). Como alternativa económica en el mismo grupo de confort tienes Mezcla Soft Terracota.",
  "detectedIntent": "algodon",
  "confidence": 0.91,
  "source": "spring-ai+ml-svm",
  "matchedAttributes": ["100% Algodón Pima", "160 g/m²", "Línea Bebé"],
  "products": [{ "id": "p-01", "nombre": "Algodón Premium Pima", "precioReferencial": 45.0, "categoria": "algodon" }],
  "substitutes": [{ "id": "p-03", "nombre": "Mezcla Soft Terracota", "precioReferencial": 38.0, "categoria": "mezclas" }],
  "isOutlier": false,
  "actions": [{ "type": "filterProducts", "category": "algodon", "label": "Ver telas de Algodón" }]
}
```

### 2.3 `POST /api/v1/quotations` *(Cierre por WhatsApp — Header: `Idempotency-Key`)*
```json
// Request
{ "items": [{ "productId": "p-01", "quantity": 10 }] }

// Response (201 Created)
{
  "codigoReferencia": "COT-2026-7B21",
  "totalReferencial": 450.0,
  "estado": "PENDIENTE_ASESOR",
  "creadaEn": "2026-11-19T22:55:00Z",
  "whatsappSummary": "Hola, Kotton. Cotización COT-2026-7B21: 10m Algodón Premium Pima (Total ref. S/ 450.00)."
}
```

### 2.4 `POST /api/v1/orders` *(Cierre Compra Directa Sandbox — Header: `Idempotency-Key`)*
> **Regla `RN-009`:** Nunca se envía ni guarda número de tarjeta real ni CVV; el campo `paymentSimulationResult` permite probar escenarios en sandbox (`APPROVE` por defecto o `DECLINE` en pruebas).

**Request:**
```json
{
  "customer": {
    "nombreCompleto": "Lucía Quispe",
    "correo": "lucia@taller-ejemplo.pe",
    "telefono": "+51999111222",
    "direccionEntrega": "Jr. Gamarra 450, La Victoria, Lima",
    "consentimientoDatos": true
  },
  "paymentMethod": "YAPE_PLIN_SANDBOX",
  "items": [
    { "productId": "p-01", "quantity": 6 },
    { "productId": "p-06", "quantity": 4 }
  ]
}
```

**Response (`201 Created`):**
```json
{
  "codigoPedido": "PED-2026-A8F3",
  "estado": "PAGADO_SIMULADO",
  "total": 398.0,
  "creadoEn": "2026-11-19T23:05:00Z",
  "pago": {
    "metodoPago": "YAPE_PLIN_SANDBOX",
    "estadoPago": "APROBADO_SIMULADO",
    "referenciaExterna": "SBX-9F31A2C4",
    "monto": 398.0,
    "aviso": "Pago procesado en entorno Sandbox (sin cargo financiero real)."
  },
  "items": [
    { "productId": "p-01", "nombre": "Algodón Premium Pima", "cantidad": 6, "precioUnitario": 45.0, "subtotal": 270.0 },
    { "productId": "p-06", "nombre": "Punto Canalé Salvia", "cantidad": 4, "precioUnitario": 32.0, "subtotal": 128.0 }
  ]
}
```

### 2.5 `GET /api/v1/orders/{codigoPedido}`
Devuelve el comprobante y estado actual del pedido (`codigoPedido`, `estado`, `total`, `creadoEn`, `pago`, `items`) **sin exponer PII sensible** (`correo`, `telefono`, `direccionEntrega`).

---

## 3. Backend Python ML (`/ml/*`) — Consumido Internamente por Java

- `GET /ml/health` → `{ "status": "ok", "models_loaded": true, "supervised_model": "SVM", "clustering_models": ["Mean-Shift", "DBSCAN"] }`
- `POST /ml/recommend` → `{ "predicted_category", "confidence", "suggested_product_ids", "mean_shift_cluster", "dbscan_cluster", "is_outlier", "substitute_product_ids" }`
- `POST /ml/substitutes` → `{ "product_id", "mean_shift_cluster", "dbscan_cluster", "is_outlier", "substitute_product_ids", "note" }`
