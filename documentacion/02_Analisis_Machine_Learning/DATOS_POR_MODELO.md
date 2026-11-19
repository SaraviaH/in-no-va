# Lista de Datos Necesarios por Modelo — Kotton Kids AI

> **Propósito:** Detallar exactamente qué variables, formato y origen de datos necesita cada modelo elegido (**TF-IDF**, **SVM**, **Mean-Shift** y **DBSCAN**), distinguiendo lo que **ya existe** en el catálogo (`codigo/in-no-va/src/data/products.ts`) de lo que **falta recopilar o estructurar**.

---

## 1. Inventario Base Disponible vs. Faltante

En el catálogo actual (`products.ts`) ya existen atributos técnicos por producto (`nombre`, `tipo`, `material`, `categoria`, `gramaje`, `elasticidad`, `tipoTejido`, `precioReferencial`, `disponibilidad`, `usos`, `lineasUso`, `caracteristicas`).  
Para entrenar y evaluar los modelos con rigor se requiere consolidar un **dataset tabular unificado** con valores numéricos limpios y suficientes observaciones por clase.

---

## 2. Datos Necesarios por Modelo

### A. Para PLN: TF-IDF + Tokenización *(Comprensión de consultas en Paku)*

| Dato / Variable | Tipo | Ejemplo Kotton Kids | ¿Ya existe? | Qué necesitamos hacer |
| :--- | :---: | :--- | :---: | :--- |
| `consulta_texto` | Texto libre | *"Busco tela fresca y suave para pijama de bebé"* | Parcial (reglas en `api.ts`) | Armar banco estructurado de consultas por tipo de prenda, clima y tacto. |
| `categoria_objetivo` | Etiqueta objetivo | `algodon`, `lino`, `mezclas`, `denim` | Parcial | Etiquetar cada consulta con la categoría textil esperada. |

---

### B. Para Aprendizaje Supervisado: SVM *(Clasificación de tela recomendada)*

| Dato / Variable | Tipo | Ejemplo | ¿Ya existe? | Tratamiento requerido |
| :--- | :---: | :--- | :---: | :--- |
| `gramaje_gm2` | Numérico (float) | `160`, `185`, `210`, `340` | Sí (texto `"160 g/m²"`) | Extraer valor numérico limpio en $\text{g/m}^2$. |
| `precio_referencial` | Numérico (float, S/) | `45.0`, `62.5`, `38.0`, `55.0` | Sí | Usar directo como variable continua escalada (`StandardScaler`). |
| `elasticidad_nivel` | Categórico ordinal | `Nula (0)`, `Rígida (1)`, `Baja (2)`, `Media (3)`, `Alta (4)` | Sí (texto) | Mapear a escala ordinal `0..4`. |
| `tipo_tejido` | Categórico nominal | `Punto Jersey`, `Plano / Tafetán`, `Plano / Sarga` | Sí (texto libre) | Normalizar categorías principales + One-Hot Encoding. |
| `linea_uso_principal` | Categórico nominal | `Línea Bebé`, `Pijamería`, `Ropa Deportiva`, `Casual / Moda` | Sí (lista) | Normalizar o binarizar líneas de uso más frecuentes. |
| `suavidad_score` *(por derivar)* | Numérico ordinal (1–5) | `5` (Pima), `3` (Lino), `1` (Denim) | **No existe numérico** | Definir regla transparente o derivar desde `caracteristicas`. |
| **`categoria_objetivo`** *(Target)* | **Variable objetivo** | `algodon`, `lino`, `mezclas`, `denim`, etc. | Sí | Verificar soporte mínimo por clase antes de hacer el split Train/Test. |

---

### C. Para Aprendizaje No Supervisado: Mean-Shift y DBSCAN *(Sustitutos y telas atípicas)*

Ambos algoritmos consumen **exactamente las mismas variables numéricas escaladas** (sin incluir la etiqueta `categoria_objetivo`):

| Variable de Entrada | Unidad / Escala | Por qué es clave para agrupar telas | Escalamiento |
| :--- | :---: | :--- | :---: |
| `gramaje_gm2` | $\text{g/m}^2$ | Separa telas livianas (verano/bebé) de telas pesadas (denim/exteriores). | `StandardScaler` |
| `precio_referencial` | Soles (S/) | Permite detectar sustitutos dentro de un presupuesto cercano. | `StandardScaler` |
| `elasticidad_nivel` | Escala `0` a `4` | Diferencia telas de punto elásticas (polos/buzos) de tejidos planos rígidos. | `StandardScaler` |
| `suavidad_score` *(si se incorpora)* | Escala `1` a `5` | Agrupa telas aptas para piel sensible/infantil frente a telas estructuradas. | `StandardScaler` |

* **Visualización comparativa:** Si se utilizan más de 2 variables, se aplicará **PCA a 2 componentes** para graficar en 2D (documentando la varianza explicada), o se graficará el plano físico principal (`gramaje_gm2` vs. `precio_referencial`) con unidades explícitas.

---

## 3. Checklist de Datos Antes de Entrenar

- [ ] Consolidar el dataset tabular con casos/presentaciones representativas por categoría y declarar su procedencia.
- [ ] Limpiar cadenas como `"160 g/m²"` o `"340 g/m² (11 oz)"` a valores numéricos puros.
- [ ] Verificar valores faltantes (`NaN`) y definir estrategia de imputación.
- [ ] Confirmar que `categoria_objetivo` no entre como variable en Mean-Shift ni en DBSCAN.
- [ ] Confirmar que `StandardScaler` y `TfidfVectorizer` se ajusten (`fit`) solo sobre `Train`.
