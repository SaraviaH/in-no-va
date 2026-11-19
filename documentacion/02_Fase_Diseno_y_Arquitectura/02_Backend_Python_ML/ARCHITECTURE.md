# ARCHITECTURE.md — Backend Python ML

> **Referencia a la Arquitectura Principal:** [`../ARCHITECTURE.md`](../ARCHITECTURE.md)  
> **Nombre Oficial de la Arquitectura:** **Arquitectura de Pipeline Analítico Offline + Servicio de Inferencia Stateless (Microservicio Especializado de ML)**  
> **Ubicación prevista en Fase 03:** `codigo/backend-ml/`

---

## 1. Justificación de la Arquitectura Elegida (ADR-PY-01)

- **Alternativas evaluadas:**
  1. *Entrenar al vuelo en cada petición o al arrancar el servidor:* Aumenta latencia, rompe reproducibilidad y mezcla evaluación experimental con operación en línea.
  2. *Ejecutar scripts Python desde Java vía `ProcessBuilder`:* Alto costo de arranque de intérprete en cada consulta (incompatible con `RNF-002` < 2 s) y acoplamiento frágil por stdout.
  3. **Pipeline Offline Reproducible + Servicio FastAPI Stateless con Artefactos en Memoria** *(Elegida)*: Garantiza reproducibilidad auditable en el pipeline y respuestas en milisegundos vía HTTP JSON interno (`127.0.0.1:8000`).

---

## 2. Diagrama de Arquitectura (Pipeline Offline + Inferencia Online)

```mermaid
flowchart TD
    subgraph OFF["1. Pipeline Analítico Offline (Reproducible por CLI)"]
        CSV["data/telas_dataset.csv"] --> PREP["ml/preprocess.py — Limpieza, codificación y validación sin NaN"]
        PREP -->|"Split 80/20 estratificado previo a fit (RN-004)"| SUP["ml/train_supervised.py — TF-IDF + StandardScaler + SVM"]
        PREP -->|"Matriz física escalada sin etiqueta (RN-005)"| CLU["ml/cluster_comparison.py — Mean-Shift + DBSCAN + PCA 2D"]
        SUP --> A1["outputs/svm_pipeline.joblib"]
        SUP --> M1["outputs/metrics.json — Matriz confusión, Precision, Recall, F1"]
        CLU --> A2["outputs/clustering_artifacts.joblib"]
        CLU --> G1["outputs/mean_shift_vs_dbscan.png — >= 150 DPI, ejes, leyenda y ruido -1"]
    end

    subgraph ON["2. Servicio de Inferencia Stateless (FastAPI 127.0.0.1:8000)"]
        LIFE["Lifespan Startup — Carga .joblib en memoria una sola vez"]
        RUTAS["app/main.py — /ml/health, /ml/recommend, /ml/substitutes"]
        SCH["app/schemas.py — Pydantic v2"]
        SVC["app/inference_service.py — Inferencia pura sin estado por request"]
        A1 --> LIFE
        A2 --> LIFE
        LIFE --> SVC
        RUTAS --> SCH --> SVC
    end
```

---

## 3. Estructura de Carpetas y Módulos (`codigo/backend-ml/`)

```text
codigo/backend-ml/
├── data/
│   └── telas_dataset.csv              # Dataset textil estructurado (origen declarado, sin PII)
├── ml/
│   ├── __init__.py
│   ├── preprocess.py                  # Limpieza de gramaje ("160 g/m²" -> 160.0), mapeo elasticidad (0..4)
│   ├── train_supervised.py            # Entrenamiento y evaluación SVM sin fuga de datos
│   └── cluster_comparison.py          # Mean-Shift (bandwidth) + DBSCAN (eps, min_samples) + figura comparativa
├── app/
│   ├── __init__.py
│   ├── schemas.py                     # Contratos Pydantic (RecommendRequest/Response, SubstitutesRequest/Response)
│   ├── inference_service.py           # Carga de artefactos y lógica de predicción + búsqueda de sustitutos
│   └── main.py                        # Endpoints FastAPI y manejo de errores RFC 9457
├── outputs/
│   ├── svm_pipeline.joblib
│   ├── clustering_artifacts.joblib
│   ├── metrics.json
│   └── mean_shift_vs_dbscan.png
├── tests/
│   ├── test_no_leakage.py             # Verifica RN-004 y paridad de variables RN-005
│   └── test_api.py                    # Pruebas de /ml/health, /ml/recommend y /ml/substitutes
├── requirements.txt
└── README.md
```

---

## 4. Responsabilidades e Invariantes del Servicio Python ML

- **Stateless por petición:** El servicio no guarda sesiones de usuario ni escribe en base de datos; solo lee sus artefactos inmutables cargados al arranque.
- **Healthcheck honesto (`GET /ml/health`):** Si faltan los archivos `.joblib` en `outputs/`, reporta `models_loaded: false` y devuelve `503 Service Unavailable` en inferencia para que el Backend Java active su `java-fallback` de forma segura.
- **Determinismo:** Toda operación estocástica fija `random_state=42` y registra los parámetros exactos (`C`, `kernel`, `bandwidth`, `eps`, `min_samples`) dentro de `outputs/metrics.json`.
