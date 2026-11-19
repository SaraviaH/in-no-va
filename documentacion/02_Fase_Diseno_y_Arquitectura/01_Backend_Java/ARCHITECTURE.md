# ARCHITECTURE.md — Backend Java Core

> **Referencia a la Arquitectura Principal:** [`../ARCHITECTURE.md`](../ARCHITECTURE.md)  
> **Nombre Oficial de la Arquitectura:** **Arquitectura Hexagonal (Puertos y Adaptadores) sobre Monolito Modular**  
> **Ubicación prevista en Fase 03:** `codigo/backend-java/`

---

## 1. Justificación de la Arquitectura Elegida (ADR-JAVA-01)

- **Alternativas evaluadas:**
  1. *Arquitectura en capas acoplada a JPA y SDK de pagos:* Dificulta sustituir el pago simulado por una pasarela real (Culqi / Mercado Pago) y acopla pruebas unitarias a la BD.
  2. *Microservicios por cada entidad (`catalogo`, `pedidos`, `pagos`):* Sobreingeniería operativa para el equipo; introduce transacciones distribuidas innecesarias entre pedido y stock.
  3. **Monolito Modular con Puertos y Adaptadores (Hexagonal Ligera)** *(Elegida)*: Mantiene atomicidad ACID local entre `pedidos`, `pagos` y `telas.stock_metros`, mientras desacopla Python ML (`MlRecommenderPort`), LLM externo (`LlmChatPort`) y pasarela de pago (`PaymentGatewayPort`).

---

## 2. Diagrama de Arquitectura Hexagonal (Puertos y Adaptadores)

```mermaid
flowchart LR
    subgraph IN["Adaptadores de Entrada (REST /api/v1/*)"]
        R1["CatalogoController (/categories, /products)"]
        R2["CotizacionController (/quotations)"]
        R3["PedidoController (/orders)"]
        R4["AsistenteController (/assistant/query)"]
        ERR["GlobalExceptionHandler (RFC 9457)"]
    end

    subgraph CORE["Núcleo Hexagonal (Sin Spring ni JPA)"]
        PI["Puertos de Entrada (Use Cases)"]
        APP["Servicios (Catalogo, Cotizacion, Pedido, AsistenteOrquestador)"]
        DOM["Dominio Puro (Tela, Cotizacion, Pedido, Pago, RN-001..RN-009)"]
        PO["Puertos de Salida (TelaRepo, CotizacionRepo, PedidoRepo, MlPort, LlmChatPort, PaymentGatewayPort)"]
        PI --> APP --> DOM
        APP --> PO
    end

    subgraph OUT["Adaptadores de Salida (Driven Adapters)"]
        A1["JpaPersistenceAdapters (PostgreSQL / H2)"]
        A2["MlHttpAdapter (RestClient -> Python ML /ml/*)"]
        A3["SpringAiChatAdapter (Spring AI -> LLM Externo)"]
        A4["SandboxPaymentAdapter (Pago Simulado -> futuro Culqi/MP)"]
    end

    R1 --> PI
    R2 --> PI
    R3 --> PI
    R4 --> PI
    PO --> A1
    PO --> A2
    PO --> A3
    PO --> A4
```

---

## 3. Estructura de Paquetes (`codigo/backend-java/`)

```text
codigo/backend-java/src/main/java/com/kottonkids/
├── domain/
│   ├── model/           # Tela, Categoria, Cotizacion, Cliente, Pedido, PedidoItem, Pago, RecomendacionMl
│   ├── exception/       # TelaNoEncontradaException, StockInsuficienteException, CantidadInvalidaException, ConflictoIdempotenciaException
│   └── port/
│       ├── in/          # ConsultarCatalogoUseCase, CrearCotizacionUseCase, CrearPedidoUseCase, ConsultarPedidoUseCase, ConsultarAsistenteUseCase
│       └── out/         # TelaRepositoryPort, CotizacionRepositoryPort, PedidoRepositoryPort, MlRecommenderPort, LlmChatPort, PaymentGatewayPort
├── application/
│   └── service/         # CatalogoService, CotizacionService, PedidoService, AsistenteOrquestadorService
└── infrastructure/
    ├── adapter/
    │   ├── in/rest/     # Controllers, DTOs (camelCase), GlobalExceptionHandler (RFC 9457)
    │   └── out/
    │       ├── jpa/     # Entidades JPA (@Version en TelaEntity), SpringDataRepositories, Mappers
    │       ├── ml/      # MlHttpAdapter (connectTimeout 400ms, readTimeout 1200ms)
    │       ├── ai/      # SpringAiChatAdapter (Spring AI ChatClient con API Key desde env y fallback)
    │       └── payment/ # SandboxPaymentAdapter (simula Tarjeta/Yape-Plin sin guardar PAN/CVV)
    └── config/          # Beans, CORS por entorno (dev/prod), RestClient, Spring AI
```

---

## 4. Límites Transaccionales, Concurrencia y Manejo de Fallos

| Caso de Uso | Transacción / Concurrencia | Invariantes | Manejo de Fallo |
| :--- | :--- | :--- | :--- |
| `ConsultarCatalogoUseCase` | `@Transactional(readOnly = true)` | `RN-001` | `404` RFC 9457 si `id` no existe. |
| `CrearCotizacionUseCase` | `@Transactional` (`Read Committed`) | `RN-001`, `RN-002`, `RN-003` | `400` cantidad, `404` tela, `409` idempotencia. |
| `CrearPedidoUseCase` | `@Transactional` + bloqueo optimista `@Version` en `telas.stock_metros` y `UNIQUE (idempotency_key)` | `RN-001`, `RN-002`, `RN-003`, `RN-008`, `RN-009` | `409 Conflict` ante stock insuficiente o colisión concurrente; `402/422` si el pago sandbox resulta `RECHAZADO_SIMULADO` (revierte descuento de stock). |
| `ConsultarAsistenteUseCase` | Sin transacción abierta durante HTTP a Python ML ni LLM externo; lectura `readOnly` en BD | `RN-001`, `RN-006`, `RN-007` | Degradación `spring-ai+ml-svm` → `ml-svm` → `java-fallback`. |
