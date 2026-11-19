# 03. Viabilidad y Riesgos (Enfoque de Negocio)

> **Fase del SDLC:** 01 · Planificación y Análisis de Requisitos  
> **Regla de Operación:** Evaluación de factibilidad operativa, comercial y riesgos del proyecto sin entrar en detalles de implementación técnica.

---

## 1. Evaluación de Viabilidad

| Dimensión | Nivel | Sustento de Negocio |
| :--- | :---: | :--- |
| **Viabilidad Comercial** | **Alta** | Al ofrecer un cierre híbrido (compra directa en línea o cotización con asesor), atiende tanto a compradores rápidos de lotes pequeños como a talleres mayoristas. |
| **Viabilidad Operativa** | **Alta** | Permite automatizar pedidos estándar con comprobante inmediato mientras conserva el canal humano para dudas de partida o compras grandes, y prepara la plataforma para despliegue web. |
| **Viabilidad de Información** | **Media (Con observación)** | Se cuenta con fichas técnicas del portafolio inicial; el registro de pedidos permitirá acumular historial real de demanda para enriquecer futuras iteraciones. |

---

## 2. Matriz de Riesgos de Negocio

| ID | Riesgo | Probabilidad | Impacto | Severidad | Mitigación |
| :---: | :--- | :---: | :---: | :---: | :--- |
| **RSK-01** | **Datos insuficientes o poco representativos:** Que la base inicial de casos sea pequeña para reflejar todas las consultas reales de los clientes. | **Media** | **Alto** | **Alta** | Ampliar casos con validación comercial, recolectar demanda disociada de pedidos (`RF-013`) y declarar con transparencia las limitaciones iniciales. |
| **RSK-02** | **Recomendación imprecisa en pedidos críticos:** Que un cliente confíe en una sugerencia automática para una producción grande sin confirmar stock o tacto real. | **Baja** | **Alto** | **Media** | Mantener visible la opción de asesoría humana para pedidos mayoristas y mostrar disponibilidad clara en cada tela. |
| **RSK-03** | **Compras concurrentes o pedidos duplicados:** Que dos clientes compren el último metraje disponible a la vez o reenvíen un pago por error de red. | **Media** | **Alto** | **Alta** | Controlar disponibilidad de forma atómica al confirmar el pedido y evitar duplicados ante reintentos. |
| **RSK-04** | **Manejo indebido de datos personales o de pago:** Recopilar datos excesivos del comprador o exponer información de tarjeta. | **Baja** | **Crítico** | **Alta** | Usar modo de pruebas/simulado en este ciclo, nunca almacenar datos sensibles de tarjeta y pedir solo datos mínimos con consentimiento. |
| **RSK-05** | **Sobrecarga de alcance (Scope Creep):** Intentar agregar facturación tributaria o couriers externos antes de estabilizar asesoría inteligente y checkout híbrido. | **Media** | **Medio** | **Media** | Mantener las exclusiones acordadas en `README_RETO.md`. |
