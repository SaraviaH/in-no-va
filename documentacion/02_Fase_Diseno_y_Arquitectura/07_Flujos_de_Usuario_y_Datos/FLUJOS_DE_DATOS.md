# FLUJOS_DE_DATOS.md — Flujo y Transformación de Datos End-to-End

> **Fase del SDLC:** Fase 02 · Diseño y Arquitectura  
> **Propósito:** Trazar cómo viajan, se validan, persisten y protegen los datos entre Frontend, Backend Java (**Spring AI + Pedidos/Pagos Sandbox**), Backend Python ML y Base de Datos.

---

## 1. Flujo de Datos del Chatbot Paku (Spring AI + Python ML + Catálogo BD)

```mermaid
flowchart TD
    D0["1. Entrada Cliente — prompt (texto/voz) y activeProductId"]
    D1["2. Frontend (api.ts) — Valida longitud >= 3 y envía POST /api/v1/assistant/query"]
    D2["3. Backend Java (AsistenteOrquestadorService) — Bean Validation 3..500 chars"]
    D3["4A. Backend Python ML (/ml/recommend) — TF-IDF + SVM y Mean-Shift + DBSCAN"]
    D4["4B. Base de Datos (PostgreSQL/H2) — Recupera fichas reales y sustitutos vigentes"]
    D5["5. Spring AI (SpringAiChatAdapter) — Redacta respuesta natural con fichas públicas (cero PII)"]
    D6["6. Respuesta Java — text, products[], substitutes[], isOutlier, source, actions[]"]
    D7["7. Frontend (validateAssistantAction) — Filtra actions[] contra lista blanca"]

    D0 --> D1 --> D2
    D2 -->|"Timeout 1200ms"| D3
    D3 --> D4
    D2 -->|"Si Python ML falla (java-fallback)"| D4
    D4 -->|"Contexto Grounded (solo fichas públicas)"| D5
    D5 -->|"LLM OK (spring-ai+ml-svm)"| D6
    D4 -->|"Sin API Key o falla LLM (plantilla local ml-svm)"| D6
    D6 --> D7
```

---

## 2. Flujo de Datos de Compra Directa (Checkout + Pago Sandbox + Demanda Anónima)

```mermaid
flowchart LR
    O1["Frontend (CheckoutModal) — customer (con consentimiento) + paymentMethod + items[] + Idempotency-Key"]
    O2["Java PedidoService (@Transactional) — Valida 1..200, stock (@Version) y calcula total en BigDecimal"]
    O3["SandboxPaymentAdapter (PaymentGatewayPort) — Simula cobro sin guardar PAN/CVV (RN-009)"]
    O4["PostgreSQL / H2 (ACID) — INSERT clientes, pedidos, pedido_items, pagos + UPDATE telas.stock_metros"]
    O5["201 Created — Comprobante PED-XXXX (sin PII en consulta pública posterior)"]
    O6["Vista Anónima (vw_demanda_telas_anonima) — Solo tela_id, categoria, cantidad, fecha (cero PII -> RF-013)"]

    O1 --> O2 --> O3 --> O4 --> O5
    O4 -.->|"Disociación estricta (RN-007)"| O6
```

---

## 3. Flujo de Datos de Cotización por WhatsApp

```mermaid
flowchart LR
    C1["Front (CartProvider) — localStorage kotton:cart:v1"]
    C2["POST /api/v1/quotations — Header Idempotency-Key + items[]"]
    C3["Java CotizacionService — Valida 1..200 y calcula total en BigDecimal desde BD"]
    C4["Base de Datos (ACID Read Committed) — INSERT cotizaciones (TIMESTAMPTZ UTC) e items"]
    C5["201 Created — codigoReferencia COT-XXXX + whatsappSummary"]

    C1 --> C2 --> C3 --> C4 --> C5
```

---

## 4. Flujo de Datos del Pipeline Offline de Machine Learning (Sin Fuga de Datos)

```mermaid
flowchart LR
    CSV["data/telas_dataset.csv — atributos técnicos y consultas (cero PII)"]
    PREP["ml/preprocess.py — Limpia gramaje (g/m2) y elasticidad (0..4)"]
    SPLIT["Split 80/20 Estratificado (random_state=42)"]
    FIT["Train 80% — fit(TF-IDF + StandardScaler + SVM)"]
    TEST["Test 20% — transform() y evaluación real"]
    CLU["Variables físicas escaladas (sin etiqueta) — Mean-Shift + DBSCAN"]
    OUT["outputs/ — .joblib, metrics.json y mean_shift_vs_dbscan.png"]

    CSV --> PREP
    PREP --> SPLIT
    SPLIT --> FIT --> OUT
    SPLIT --> TEST --> OUT
    PREP --> CLU --> OUT
```

---

## 5. Cadena de Degradación de Datos (*Fallback Chain*)

| Nivel | Estado del Sistema | `source` reportado | Experiencia resultante |
| :-: | :--- | :---: | :--- |
| **1 (Óptimo)** | Java + BD + Python ML + Spring AI activos | `spring-ai+ml-svm` | Clasificación SVM + sustitutos Mean-Shift/DBSCAN + redacción natural con Spring AI + Checkout Sandbox y WhatsApp. |
| **2 (Sin API Key LLM)** | Java + BD + Python ML activos | `ml-svm` | Clasificación SVM + sustitutos con plantilla Java + Checkout Sandbox y WhatsApp operativos. |
| **3 (Sin Python ML)** | Solo Java + BD activos | `java-fallback` | Búsqueda en BD + Checkout Sandbox y WhatsApp operativos. |
| **4 (Sin Backends)** | Solo Frontend abierto | `local-fallback` | Heurística local en `api.ts` + cotización directa por WhatsApp (checkout directo indica que requiere conexión al servidor). |
