# ARCHITECTURE.md — Modelo y Diccionario de Persistencia

> **Referencia a la Arquitectura Principal:** [`../ARCHITECTURE.md`](../ARCHITECTURE.md)  
> **Nombre Oficial de la Arquitectura:** **Arquitectura de Persistencia Híbrida — Modelo Relacional 3FN (PostgreSQL en producción / H2 en `dev`) + Almacén de Artefactos Analíticos ML**  
> **Estado:** Propuesta de diseño (esquema y migraciones **no ejecutadas aún**; pendientes de comprobación con motor real en Fase 03/04).

- **Alcance, motor y versión reales:** Persistencia transaccional de catálogo, stock, cotizaciones, clientes, pedidos y pagos sandbox para Backend Java en **PostgreSQL 16** (despliegue y local) / **H2 modo PostgreSQL** (`dev` rápido); persistencia analítica libre de PII en `codigo/backend-ml/data/` y `outputs/`.
- **Fuentes canónicas de migraciones (Fase 03):** `codigo/backend-java/src/main/resources/db/migration/V1..V4__*.sql` (Flyway) y `codigo/backend-ml/data/telas_dataset.csv`.

---

## 1. Justificación Formal de Normalización (Dependencias Funcionales Reales)

| Forma Normal | Dependencia Funcional / Regla Analizada | Solución y Justificación | Excepción / Coste Documentado |
| :---: | :--- | :--- | :--- |
| **1FN** | En `products.ts` existen grupos repetidos (`usos[]`, `lineasUso[]`, `caracteristicas[]`, `imagenes[]`). Claves candidatas identificadas: `categorias(id)` y `categorias(nombre)`; `telas(id)`; `clientes(id)` y `clientes(correo)`; `pedidos(id)`, `pedidos(codigo_pedido)` y `pedidos(idempotency_key)`; `pagos(id)`, `pagos(pedido_id)` y `pagos(referencia_externa)`. | Se aseguran dominios atómicos descomponiendo `tela_usos`, `tela_caracteristicas`, `tela_imagenes`, `cotizacion_items` y `pedido_items`. Elegir `BIGINT` o `VARCHAR` como PK es decisión de implementación y **no demuestra** normalización. | Consultas de detalle requieren `JOIN` sobre tablas hijas indexadas por `tela_id` o `pedido_id`. |
| **2FN** | En `cotizacion_items` la clave candidata natural es `(cotizacion_id, tela_id)` y en `pedido_items` es `(pedido_id, tela_id)`. Todos los atributos no primos (`cantidad`, `precio_unitario`, `subtotal`) dependen de la clave compuesta completa y no de una parte propia. | Ningún atributo no primo depende parcialmente de alguna clave candidata (primaria o alterna). **Aclaración metodológica:** guardar `precio_unitario` en `pedido_items` y `cotizacion_items` obedece a una **regla temporal del negocio** (conservar el precio vigente en el momento de la transacción) y **no** se usa como demostración de 2FN. | Si cambia el precio en `telas`, los pedidos y cotizaciones históricas conservan su precio original. |
| **3FN** | Para cada dependencia funcional no trivial $X \to A$: en `pedidos`, `cliente_id -> clientes.nombre_completo, clientes.correo, clientes.telefono` se separa en `clientes` (evitando dependencia transitiva `pedido.id -> cliente_id -> correo`); en `telas`, `categoria_id -> categorias.nombre` se separa en `categorias`. | Toda descomposición cumple **unión sin pérdida** y **preservación de dependencias**. Además `pagos` separa el ciclo de pago (`metodo_pago`, `estado_pago`, `referencia_externa`) de la cabecera de `pedidos`. | **Desnormalización controlada en `subtotal` y `total`:** calculados atómicamente con `BigDecimal` dentro de `PedidoService`/`CotizacionService` para consulta directa de comprobantes. |

---

## 2. Modelo Conceptual y Lógico (Entidad-Relación)

```mermaid
erDiagram
    CATEGORIAS ||--o{ TELAS : "clasifica (1:N)"
    TELAS ||--o{ TELA_USOS : "aplica_en (1:N)"
    TELAS ||--o{ TELA_CARACTERISTICAS : "describe (1:N)"
    TELAS ||--o{ TELA_IMAGENES : "muestra (1:N)"
    TELAS ||--o{ COTIZACION_ITEMS : "cotizada_en (1:N)"
    COTIZACIONES ||--|{ COTIZACION_ITEMS : "contiene (1:N)"
    CLIENTES ||--o{ PEDIDOS : "realiza (1:N)"
    PEDIDOS ||--|{ PEDIDO_ITEMS : "contiene (1:N)"
    TELAS ||--o{ PEDIDO_ITEMS : "vendida_en (1:N)"
    PEDIDOS ||--|| PAGOS : "liquidado_por (1:1)"

    CATEGORIAS {
        varchar id PK
        varchar nombre UK
        text descripcion
    }

    TELAS {
        varchar id PK
        varchar categoria_id FK
        varchar nombre
        numeric gramaje_gm2
        varchar elasticidad
        numeric precio_referencial
        numeric stock_metros
        varchar disponibilidad
        int cluster_meanshift
        int cluster_dbscan
        boolean es_atipica
        boolean activo
        bigint version
    }

    TELA_USOS {
        bigint id PK
        varchar tela_id FK
        varchar tipo_etiqueta
        varchar valor
    }

    TELA_CARACTERISTICAS {
        bigint id PK
        varchar tela_id FK
        varchar valor
    }

    TELA_IMAGENES {
        bigint id PK
        varchar tela_id FK
        varchar url_recurso
        int orden
    }

    COTIZACIONES {
        bigint id PK
        varchar codigo_referencia UK
        varchar idempotency_key UK
        numeric total_referencial
        varchar estado
        timestamptz creada_en
    }

    COTIZACION_ITEMS {
        bigint id PK
        bigint cotizacion_id FK
        varchar tela_id FK
        int cantidad
        numeric precio_unitario_ref
        numeric subtotal_ref
    }

    CLIENTES {
        bigint id PK
        varchar nombre_completo
        varchar correo UK
        varchar telefono
        boolean consentimiento_datos
        timestamptz creado_en
    }

    PEDIDOS {
        bigint id PK
        varchar codigo_pedido UK
        bigint cliente_id FK
        varchar idempotency_key UK
        varchar direccion_entrega
        numeric total
        varchar estado
        timestamptz creado_en
    }

    PEDIDO_ITEMS {
        bigint id PK
        bigint pedido_id FK
        varchar tela_id FK
        int cantidad
        numeric precio_unitario
        numeric subtotal
    }

    PAGOS {
        bigint id PK
        bigint pedido_id FK
        varchar metodo_pago
        varchar estado_pago
        varchar referencia_externa UK
        numeric monto
        timestamptz procesado_en
    }
```

### Restricciones, Borrado, Índices y Concurrencia ACID (PostgreSQL)
- **Restricciones `CHECK` clave:**
  - `telas`: `precio_referencial > 0`, `gramaje_gm2 > 0`, `stock_metros >= 0`, `elasticidad IN ('Alta','Media','Baja','Nula','Rígida')`, `disponibilidad IN ('En stock','Pocas unidades','Bajo pedido')`.
  - `cotizacion_items` y `pedido_items`: `cantidad BETWEEN 1 AND 200` (`RN-002`), `precio_unitario > 0`, `subtotal = cantidad * precio_unitario`.
  - `pedidos`: `total >= 0`, `estado IN ('PENDIENTE_PAGO','PAGADO_SIMULADO','RECHAZADO','CANCELADO')`.
  - `pagos`: `metodo_pago IN ('TARJETA_SANDBOX','YAPE_PLIN_SANDBOX')`, `estado_pago IN ('PENDIENTE','APROBADO_SIMULADO','RECHAZADO_SIMULADO')`, `monto > 0` (**cero columnas PAN/CVV**, `RN-009`).
  - `clientes`: `consentimiento_datos = TRUE` para registrar compra directa.
- **Borrado seguro:** `ON DELETE RESTRICT` en `cotizacion_items.tela_id`, `pedido_items.tela_id`, `pedidos.cliente_id` y `telas.categoria_id`; *soft delete* (`telas.activo = false`) para nunca romper historial comercial.
- **Concurrencia y aislamiento ACID en PostgreSQL:**
  - **Nivel `Read Committed` + Bloqueo Optimista (`telas.version`):** Al confirmar un pedido (`POST /api/v1/orders`), la transacción atómica valida y descuenta `stock_metros`, inserta `pedidos`, `pedido_items` y `pagos`. Si dos compras simultáneas compiten por la misma tela, la versión desactualizada lanza fallo optimista (`409 Conflict`) o reintento controlado sin permitir `stock_metros < 0`.
  - **Idempotencia en BD:** `UNIQUE (idempotency_key)` en `cotizaciones` y `pedidos` impide duplicar órdenes ante reintentos de red.

---

## 3. Diccionario Multi-Stack de Persistencia

| Campo | Significado | Tipo Persistido (PostgreSQL / H2) | Tipo Backend (Java / Python) | Tipo Frontend (`TS`) | Unidad | Restricciones | Privacidad / Origen |
| :--- | :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| `telas.id` | Código de tela | `VARCHAR(32)` | Java: `String` / Py: `str` | `string` (`"p-01"`) | — | `PK`, `NOT NULL` | Público / Catálogo |
| `telas.gramaje_gm2` | Peso superficial | `NUMERIC(8,2)` | Java: `BigDecimal` / Py: `float64` | `gramaje?: string` | $\text{g/m}^2$ | `CHECK (> 0)` | Público / Ficha técnica |
| `telas.precio_referencial` | Precio por metro | `NUMERIC(10,2)` | Java: `BigDecimal` / Py: `float64` | `number` *(display)* | PEN (S/) | `CHECK (> 0)` | Público / Comercial |
| `telas.stock_metros` | Metraje disponible | `NUMERIC(10,2)` | Java: `BigDecimal` | `disponibilidad` | Metros | `CHECK (>= 0)` | Interno / Inventario |
| `telas.version` | Control concurrencia optimista | `BIGINT` | Java: `Long` (`@Version`) | *(No expuesto)* | — | `NOT NULL DEFAULT 0` | Técnico / Servidor |
| `clientes.nombre_completo` | Nombre del comprador | `VARCHAR(120)` | Java: `String` | `string` | — | `NOT NULL` | **PII — Nunca sale a ML/LLM** |
| `clientes.correo` | Correo para comprobante | `VARCHAR(160)` | Java: `String` | `string` | — | `UK`, `NOT NULL` | **PII — Nunca sale a ML/LLM** |
| `clientes.telefono` | Teléfono de contacto | `VARCHAR(24)` | Java: `String` | `string` | — | `NOT NULL` | **PII — Nunca sale a ML/LLM** |
| `pedidos.id` | ID técnico de pedido | `BIGINT GENERATED BY DEFAULT AS IDENTITY` | Java: `Long` | *(Expuesto vía `codigoPedido` o `string`)* | — | `PK` | Interno / Sistema |
| `pedidos.codigo_pedido` | Código de seguimiento | `VARCHAR(32)` | Java: `String` | `string` (`"PED-2026-0001"`) | — | `UK`, `NOT NULL` | Comercial / Generado |
| `pedidos.total` | Monto total del pedido | `NUMERIC(12,2)` | Java: `BigDecimal` | `number` *(display)* | PEN (S/) | `CHECK (>= 0)` | Comercial / Calculado en Java |
| `pedidos.creado_en` | Instante de compra UTC | `TIMESTAMPTZ` | Java: `Instant` | `string` (ISO-8601 `Z`) | UTC | `NOT NULL` | Técnico / Servidor |
| `pagos.metodo_pago` | Canal simulado/pasarela | `VARCHAR(32)` | Java: `MetodoPagoEnum` | `"TARJETA_SANDBOX"\|"YAPE_PLIN_SANDBOX"` | — | `CHECK` | Sin PAN/CVV (`RN-009`) |
| `pagos.referencia_externa` | Código de transacción | `VARCHAR(64)` | Java: `String` | `string` | — | `UK`, `NOT NULL` | Generado por adaptador |
| `pedido_items.cantidad` | Metros comprados | `INTEGER` | Java: `int` / Py: `int` *(agregado anónimo)* | `number` | Metros | `CHECK (1..200)` | Disociado para ML (`RF-013`) |

---

## 4. Precisión, Migraciones, Privacidad Analítica y Verificación Pendiente

- **Precisión entre fronteras:** `NUMERIC` ↔ `BigDecimal` en Java (prohibido `double`/`float`); `TIMESTAMPTZ` ↔ `Instant` en Java (prohibido `LocalDateTime`) ↔ ISO-8601 UTC; cualquier `BIGINT` expuesto a JS se serializa como `string`.
- **Recolección disociada para ML (`RF-013`, `RN-007`):** Una vista o consulta agregada (`vw_demanda_telas_anonima`) extrae únicamente `(tela_id, categoria_id, SUM(cantidad), fecha_dia)` sin hacer `JOIN` con `clientes` ni `direccion_entrega`.
- **Migraciones Flyway propuestas (pendientes de ejecución en Fase 03/04):**
  - `V1__create_catalogo_schema.sql`
  - `V2__seed_catalogo_kotton.sql` (6 categorías y 8 telas de `products.ts` con `stock_metros` inicial)
  - `V3__create_cotizaciones_schema.sql`
  - `V4__create_clientes_pedidos_pagos.sql` (incluye vista anónima de demanda)
- **Recuperación:** En PostgreSQL desplegado se contempla `pg_dump -Fc` y validación periódica de restauración (`pg_restore` en instancia limpia), ya que una copia sin prueba de restauración no demuestra recuperación.
