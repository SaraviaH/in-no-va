# 02. Análisis de Machine Learning — Kotton Kids AI

> **Propósito:** Definir una arquitectura analítica limpia con **un modelo por problema independiente**, evitando redundancia. Cada técnica resuelve una necesidad específica de **Kotton Kids AI**.  
> **Separación respecto al Chatbot Generativo:** Los modelos aquí documentados (**TF-IDF**, **SVM**, **Mean-Shift** y **DBSCAN**) conforman el **motor analítico propio en Python** (clasificación de categoría, sustitutos y telas atípicas). La redacción conversacional natural del chatbot Paku se delega aparte a **Spring AI** en el Backend Java (ver [`../02_Fase_Diseno_y_Arquitectura/07_Flujos_de_Usuario_y_Datos/FLUJOS_DE_DATOS.md`](../02_Fase_Diseno_y_Arquitectura/07_Flujos_de_Usuario_y_Datos/FLUJOS_DE_DATOS.md)).  
> **Tablas de variables y datos necesarios por modelo:** Ver [`DATOS_POR_MODELO.md`](DATOS_POR_MODELO.md).

---

## 1. Flujo General de Inteligencia Artificial en Kotton Kids AI

```mermaid
flowchart TD
    U["Consulta del cliente en Paku (texto o voz)"] --> PLN["1. PLN: TF-IDF + Tokenización"]
    PLN -->|"Vector numérico de intención"| SVM["2. Supervisado: SVM"]
    SVM -->|"Predice categoría o tela principal"| CAT["Consulta catálogo y stock/precio"]
    CAT -->|"¿Disponible y dentro de presupuesto?"| DEC{"¿Cumple?"}
    DEC -->|"Sí"| RESP["Muestra tela recomendada + ficha técnica"]
    DEC -->|"No (caro o poco stock)"| CLU["3. No Supervisado: Mean-Shift + DBSCAN"]
    CLU -->|"Mismo cluster de similitud"| SUST["Sugiere telas sustitutas equivalentes"]
    CLU -->|"Ruido (-1) en DBSCAN"| ATIP["Advierte tela especializada sin sustituto directo"]
    RESP --> WA["Cotización asistida vía WhatsApp (revisión humana)"]
    SUST --> WA
    ATIP --> WA
```

---

## 2. Modelo de Aprendizaje Supervisado (Problema 1: Clasificación de Recomendación)

| Modelo | Función técnica | ¿En qué ayuda en la página web / al usuario? | Rol en el proyecto |
| :--- | :--- | :--- | :---: |
| **SVM (Support Vector Machine)** | Encuentra el hiperplano óptimo que separa categorías textiles maximizando el margen respecto a los casos frontera (*vectores de soporte*), usando *kernels* (`linear`, `rbf`). | Clasifica la necesidad del cliente (prenda, clima, tacto o perfil técnico) para recomendarle de inmediato la categoría de tela más adecuada en el asistente Paku. | **Único modelo supervisado elegido** |

---

## 3. Modelos de Aprendizaje No Supervisado (Problema 2: Sustitutos y Telas Atípicas)

| Modelo | Función técnica | ¿En qué ayuda en la página web / al usuario? | Diferencia clave |
| :--- | :--- | :--- | :--- |
| **Mean-Shift** | Desplaza cada tela hacia el pico de densidad (*modo*) más cercano dentro de un radio definido por el **ancho de banda (*bandwidth*)**, descubriendo automáticamente cuántos grupos existen. | Agrupa el catálogo en familias naturales de confort, peso y precio para mostrarle al usuario **telas sustitutas** dentro de la misma familia cuando su primera opción es costosa o tiene poco stock. | No requiere fijar $K$ de antemano; asigna toda tela a un grupo. |
| **DBSCAN** | Agrupa telas densamente conectadas según el radio **`eps`** y el mínimo de vecinos **`min_samples`**, marcando los puntos aislados como **ruido (`-1`)**. | Confirma qué telas forman núcleos sólidos intercambiables y advierte cuándo una tela es **atípica o muy especializada** (ruido, ej. denim pesado o seda) sin reemplazo directo. | Detecta explícitamente telas atípicas (**ruido**) y grupos de forma arbitraria. |

---

## 4. Algoritmos y Técnicas que se Usan por Módulo del Sistema

| Módulo / Problema Independiente | Algoritmo / Técnica | Entrada | Salida hacia la web / usuario |
| :--- | :--- | :--- | :--- |
| **Comprensión de lenguaje natural (Paku)** | **TF-IDF + Tokenización** | Texto libre del cliente (ej. *"tela suave para pijama de bebé"*). | Vector numérico ponderado con términos textiles clave. |
| **Clasificación de tela recomendada** | **SVM** | Vector TF-IDF y/o perfil técnico escalado. | Categoría o tela principal recomendada. |
| **Detección de sustitutos y telas atípicas** | **Mean-Shift + DBSCAN** | Variables técnicas escaladas del catálogo (`gramaje`, `precio`, `elasticidad`, etc.). | Familias de telas equivalentes + alertas de telas atípicas (ruido). |
| **Visualización comparativa de clusters** | **PCA 2D** *(si hay > 2 variables)* | Matriz de variables técnicas escaladas. | Gráfico comparativo lado a lado (Mean-Shift vs. DBSCAN). |

---

## 5. Flujo Experimental Sin Fuga de Datos (*No Data Leakage*)

```mermaid
flowchart LR
    DS["Dataset Textil Limpio"] --> SPLIT["Separación Train / Test (80 / 20)"]
    SPLIT -->|"Solo Train"| FIT["Ajustar (fit) Escalador / TF-IDF + Entrenar SVM"]
    SPLIT -->|"Solo Test"| TRANS["Aplicar (transform) sin reajustar"]
    FIT --> EVAL["Evaluar SVM en Test (Matriz de confusión, Precision, Recall, F1)"]
    TRANS --> EVAL
    DS -->|"Variables físicas escaladas (sin etiqueta)"| UNS["Mean-Shift + DBSCAN"]
    UNS --> GRAF["Gráficos comparativos (ejes, leyenda y ruido en DBSCAN)"]
```

1. **Sin fuga de datos:** El escalador y el vectorizador TF-IDF se ajustan (`fit`) únicamente con el conjunto de entrenamiento.
2. **Mismo espacio en clustering:** Mean-Shift y DBSCAN se ejecutan sobre exactamente las mismas variables escaladas para que sus gráficos y grupos sean comparables.
3. **Privacidad y control humano:** No se utilizan datos personales identificables y toda cotización final pasa por revisión humana vía WhatsApp.
