# 04. Base de Datos y Persistencia — Kotton Kids AI

> **Fase del SDLC:** Fase 02 · Diseño y Arquitectura  
> **Arquitectura oficial de esta área:** Ver [`ARCHITECTURE.md`](ARCHITECTURE.md) (*Arquitectura de Persistencia Híbrida: Modelo Relacional 3FN + Almacén Analítico de Artefactos ML*) · Enlace a la [Arquitectura Principal](../ARCHITECTURE.md).

---

## 1. Objetivo

Garantizar la **integridad, exactitud numérica y trazabilidad** de los datos de **Kotton Kids AI** separando limpiamente:
1. **Persistencia transaccional (propiedad del Backend Java):** catálogo de categorías y telas, atributos multivaluados normalizados y registro de solicitudes de cotización.
2. **Persistencia analítica (propiedad del Backend Python ML):** dataset tabular curado (`telas_dataset.csv`), modelos serializados (`.joblib`), métricas (`metrics.json`) y gráficos (`mean_shift_vs_dbscan.png`).

---

## 2. ¿Por qué este Enfoque de Persistencia?

- **Integridad relacional real (3FN + restricciones en motor):** Las reglas de negocio (`RN-001`..`RN-003`) no deben depender solo de validaciones en pantalla; se refuerzan con `PK`, `FK (ON DELETE RESTRICT)`, `UNIQUE` y `CHECK` directamente en SQL.
- **Separación de cargas transaccionales y analíticas:** El entrenamiento de SVM/Mean-Shift/DBSCAN consume archivos tabulares reproducibles sin bloquear ni acoplarse a tablas operativas de cotización.
- **Compatibilidad Local-First:** El esquema ANSI SQL funciona tanto en **H2 en modo PostgreSQL** (desarrollo local rápido) como en **PostgreSQL 16** (entorno completo).

---

## 3. ¿Cómo se Implementa?

- **Normalización demostrada por dependencias funcionales reales (1FN, 2FN y 3FN):** Se descomponen arreglos del catálogo (`usos`, `lineasUso`, `caracteristicas`, `imagenes`) en tablas hijas verificando unión sin pérdida y preservación de dependencias.
- **Migraciones versionadas con Flyway:** `V1__create_catalogo_schema.sql`, `V2__seed_catalogo_kotton.sql` y `V3__create_cotizaciones_schema.sql` (propuestas en Fase 02; su ejecución y validación en motor real corresponden a Fase 03/04).
- **Transacciones ACID:** Aislamiento `Read Committed` (predeterminado en PostgreSQL) combinado con restricción `UNIQUE (idempotency_key)` para proteger creación concurrente de cotizaciones.

---

## 4. Buenas Prácticas Aplicadas

- **No confundir clave sustituta con normalización:** Elegir `BIGSERIAL` o `VARCHAR` como clave primaria es una decisión de implementación y no demuestra 1FN/2FN/3FN; la normalización se justifica con claves candidatas y dependencias funcionales reales.
- **Regla temporal explícita en histórico:** Guardar `precio_unitario_ref` en `cotizacion_items` responde a una regla temporal de negocio (congelar precio al cotizar), no a una prueba de 2FN.
- **Precisión numérica y temporal entre fronteras:**
  - Dinero en `NUMERIC(10,2)` ↔ `BigDecimal` en Java (nunca `float`/`double`).
  - Instantes en `TIMESTAMPTZ` ↔ `Instant`/`OffsetDateTime` en Java (nunca `LocalDateTime`, que carece de zona) ↔ ISO-8601 UTC en JSON.
  - IDs `BIGINT` transmitidos como `string` si se exponen a JavaScript cuando puedan superar `Number.MAX_SAFE_INTEGER` ($2^{53}-1$).
- **Recuperación honesta:** Una copia de seguridad sin prueba de restauración verificada no demuestra recuperación; se planifica validación de `pg_dump` / restauración en pruebas de Fase 04.
