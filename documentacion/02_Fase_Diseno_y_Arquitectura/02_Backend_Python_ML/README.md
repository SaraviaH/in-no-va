# 02. Backend Python ML (`codigo/backend-ml/`)

> **Fase del SDLC:** Fase 02 · Diseño y Arquitectura  
> **Arquitectura oficial de esta área:** Ver [`ARCHITECTURE.md`](ARCHITECTURE.md) (*Arquitectura de Pipeline Analítico Offline + Servicio de Inferencia Stateless*) · Enlace a la [Arquitectura Principal](../ARCHITECTURE.md).  
> **Análisis de modelos y variables:** Ver [`../../02_Analisis_Machine_Learning/README.md`](../../02_Analisis_Machine_Learning/README.md) y [`../../02_Analisis_Machine_Learning/DATOS_POR_MODELO.md`](../../02_Analisis_Machine_Learning/DATOS_POR_MODELO.md).

---

## 1. Objetivo

Proveer la **inteligencia analítica** de **Kotton Kids AI** mediante un servicio especializado en Python que resuelve **un problema independiente por modelo**:
1. **TF-IDF + Tokenización (PLN):** Comprensión del lenguaje natural de consultas textiles.
2. **SVM (Aprendizaje Supervisado):** Clasificación de la categoría/tela recomendada.
3. **Mean-Shift y DBSCAN (Aprendizaje No Supervisado):** Descubrimiento de grupos de telas sustitutas equivalentes y detección explícita de telas atípicas/especializadas (ruido `-1` en DBSCAN), generando además gráficos comparativos reproducibles.

---

## 2. ¿Por qué un Backend Python independiente?

1. **Ecosistema científico nativo:** `scikit-learn 1.9`, `pandas 3.0`, `numpy 2.5` y `matplotlib 3.11` ya están instalados y verificados en local.
2. **Aislamiento de cómputo y dependencias:** Entrenar modelos, escalar matrices y graficar no contamina ni sobrecarga la JVM del Backend Java Core.
3. **Reproducibilidad y auditoría:** Permite ejecutar el pipeline offline desde consola para regenerar métricas (`metrics.json`) y gráficos (`mean_shift_vs_dbscan.png`) de forma determinística e independiente del servidor HTTP.

---

## 3. ¿Cómo se Implementa?

Se divide en **dos subsistemas claramente separados**:
1. **Pipeline Offline (`ml/`):** Scripts reproducibles (`preprocess.py`, `train_supervised.py`, `cluster_comparison.py`) que leen `data/telas_dataset.csv`, entrenan/evalúan los modelos sin *data leakage* y guardan artefactos serializados (`.joblib`), métricas reales (`metrics.json`) y la figura comparativa (`mean_shift_vs_dbscan.png`).
2. **Servicio de Inferencia Online (`app/`):** API ligera en **FastAPI + Uvicorn** escuchando en `127.0.0.1:8000` (solo consumo interno desde Backend Java), que carga los artefactos `.joblib` en memoria al iniciar (`lifespan`) y expone `/ml/health`, `/ml/recommend` y `/ml/substitutes`.

---

## 4. Buenas Prácticas Aplicadas

- **Separación estricta Entrenamiento vs. Inferencia:** Nunca se entrena un modelo dentro de un endpoint HTTP; toda predicción usa artefactos ya validados y precargados en memoria.
- **Cero fuga de datos (*No Data Leakage* — `RN-004`):** El split `Train / Test` (80/20 estratificado con `random_state=42`) se realiza **antes** de ejecutar `fit` en `TfidfVectorizer` o `StandardScaler`.
- **Paridad de espacio en clustering (`RN-005`):** Mean-Shift y DBSCAN reciben exactamente la misma matriz numérica escalada, excluyendo siempre `categoria_objetivo`.
- **Tipado y validación estricta:** Esquemas Pydantic v2 para limitar longitud de `prompt` (`3..500`), validar tipos y evitar entradas malformadas.
- **Privacidad (`RN-007`):** Cero datos personales identificables en `telas_dataset.csv` ni en los logs de inferencia.
