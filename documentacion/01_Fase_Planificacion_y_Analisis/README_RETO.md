# README_RETO.md — Problemática, Visión, Misión y Alcance del Sistema

> **Fase del SDLC:** Fase 01 · Planificación y Análisis de Requisitos  
> **Regla de Operación:** Documento 100% orientado al negocio y al usuario. No contiene código, librerías, frameworks ni decisiones técnicas de implementación.

---

## 1. Declaración del Problema

### 1.1 Contexto y Problemática
Kotton Kids comercializa telas orientadas a confección infantil, pijamería, ropa casual y líneas especializadas. Sus clientes (confeccionistas, emprendedores textiles y talleres) deben elegir telas considerando múltiples factores: tipo de prenda, edad del usuario final, suavidad, peso de la tela, elasticidad, caída y presupuesto.

En el proceso tradicional, los compradores que no dominan términos textiles técnicos pierden tiempo revisando catálogos extensos o dependen de atención manual para saber qué tela conviene más. Además, cuando ya decidieron qué comprar, depender únicamente de mensajería manual frena a quienes desean concretar su compra al instante, mientras que otros compradores mayoristas siguen necesitando asesoría personalizada antes de pagar.

### 1.2 El Reto Central
> *"Brindar a los clientes y asesores de Kotton Kids una plataforma web integral de asesoría textil inteligente que traduzca las necesidades de confección en recomendaciones claras y sustitutos equivalentes, ofreciendo un cierre híbrido: compra directa automatizada en línea o cotización personalizada por mensajería."*

---

## 2. Visión y Misión del Proyecto

### Visión
Consolidar a Kotton Kids como un referente en comercio y atención digital personalizada dentro del rubro textil, combinando asesoramiento inteligente, compra en línea ágil y acompañamiento humano para talleres y emprendedores.

### Misión
Simplificar la búsqueda, comparación, cotización y compra de telas mediante una plataforma intuitiva con un asistente inteligente que oriente al cliente según su prenda y presupuesto, automatice el registro de pedidos y recolecte patrones de demanda para mejorar continuamente las recomendaciones.

---

## 3. Usuarios Objetivo (Arquetipos)

| Arquetipo | Contexto / Perfil | Necesidad Principal | Frustración Actual |
| :--- | :--- | :--- | :--- |
| **Confeccionista / Taller** | Produce lotes de ropa infantil, pijamas o prendas casuales y compra por metro o kilo. | Identificar rápido la tela adecuada, comparar sustitutos y elegir entre comprar directo o negociar cotización mayorista. | Comparar fichas de forma manual y esperar respuesta humana incluso para pedidos estándar. |
| **Emprendedor / Comprador Nuevo** | Inicia proyectos de confección y no domina especificaciones técnicas textiles. | Recibir orientación en lenguaje cotidiano (escrito o hablado) y comprar con confianza y comprobante inmediato. | Incertidumbre al elegir materiales y procesos lentos de cierre de compra. |
| **Asesor Comercial de Kotton Kids** | Atiende consultas especiales, confirma partidas mayoristas y supervisa pedidos. | Concentrarse en ventas complejas mientras el sistema automatiza consultas frecuentes y pedidos directos. | Sobrecarga atendiendo consultas repetitivas y registrando pedidos manualmente. |

---

## 4. Capacidades del Sistema (Vista de Negocio)

```mermaid
flowchart LR
    C["Cliente / Confeccionista"] --> EXP["1. Explora muestrario y ficha textil"]
    C --> ASE["2. Consulta asesoría inteligente (texto o voz)"]
    ASE --> REC["Recibe tela recomendada o alternativa equivalente"]
    EXP --> CAR["3. Arma carrito de telas"]
    REC --> CAR
    CAR --> DEC{"¿Cómo desea cerrar?"}
    DEC -->|"Compra directa"| COMP["4A. Checkout en línea + pago simulado + comprobante"]
    DEC -->|"Atención personalizada"| HUM["4B. Envía cotización estructurada al asesor"]
```

1. **Muestrario y Ficha Textil Clara:** Exploración por categorías, búsqueda y consulta detallada de propiedades, usos recomendados, disponibilidad y precio referencial.
2. **Asesoría Inteligente Interactiva:** Atención en lenguaje natural (texto y voz) que interpreta qué prenda quiere confeccionar el cliente, recomienda telas adecuadas y sugiere alternativas equivalentes.
3. **Cierre Comercial Híbrido (Compra Directa o Cotización):**
   - **Compra directa en línea:** Registro automatizado de pedido con datos mínimos de entrega, validación de disponibilidad, pago en entorno de pruebas/simulado y emisión de comprobante con código de seguimiento.
   - **Cotización asistida:** Resumen estructurado listo para enviarse al asesor comercial en compras mayoristas o consultas de partida/tono.
4. **Respaldo Analítico y Aprendizaje Continuo:** Clasificación de necesidades, agrupamiento de telas similares, detección de opciones atípicas y recolección disociada de patrones de pedidos para futuras mejoras del recomendador.

---

## 5. Límites del Alcance (Fuera de Alcance)

1. **Fuera de alcance:** Cobro financiero real con entidades bancarias en producción y facturación electrónica tributaria (en este ciclo el flujo de compra se valida de extremo a extremo con pasarela de pago en modo de pruebas/simulado, preparado para activar cobro real después).
2. **Fuera de alcance:** Integración logística con couriers externos o gestión de inventarios multi-almacén.
3. **Fuera de alcance:** Eliminación del canal de asesoría humana para pedidos mayoristas o textiles especializados.

---

## 6. Criterios de Éxito de Negocio

* [ ] El cliente logra ubicar una tela acorde a su necesidad de confección en menos pasos y sin requerir conocimientos técnicos previos.
* [ ] El sistema sugiere alternativas equivalentes cuando la primera opción no se ajusta al presupuesto o disponibilidad.
* [ ] El cliente puede completar un pedido directo con comprobante inmediato **o** enviar una cotización ordenada al asesor comercial.
* [ ] Los pedidos generan historial estructurado de demanda sin exponer datos personales en los análisis ni almacenar datos bancarios sensibles.
