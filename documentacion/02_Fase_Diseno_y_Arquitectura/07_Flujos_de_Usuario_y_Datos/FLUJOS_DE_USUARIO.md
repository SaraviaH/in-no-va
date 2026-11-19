# FLUJOS_DE_USUARIO.md — Recorridos del Usuario en Kotton Kids AI

> **Fase del SDLC:** Fase 02 · Diseño y Arquitectura  
> **Propósito:** Representar cada recorrido real del cliente (confeccionista / emprendedor) y del asesor comercial en **Kotton Kids AI**, incluyendo el **cierre híbrido** (Compra Directa Sandbox vs. Cotización por WhatsApp).

---

## 1. Flujo Principal End-to-End del Cliente (Cierre Híbrido)

```mermaid
flowchart TD
    INI["Cliente ingresa a Kotton Kids (Móvil o Desktop)"] --> DEC1{"¿Cómo prefiere buscar tela?"}
    DEC1 -->|"Explorar muestrario"| CAT["Filtra por fibra o busca en Catálogo"]
    DEC1 -->|"Pedir asesoría a Paku"| PAKU["Abre burbuja Paku (Chat de texto o Llamada de voz)"]

    CAT --> DET["Abre Modal de Ficha Técnica (gramaje, tejido, usos, precio)"]
    PAKU --> CON["Describe prenda, clima, tacto o presupuesto"]
    CON --> RES["Paku responde (Spring AI + Python ML) y muestra tarjetas"]
    RES --> DEC2{"¿Cumple presupuesto y stock?"}
    DEC2 -->|"Sí"| DET
    DEC2 -->|"No (caro o poco stock)"| ALT{"¿Existen sustitutos en su cluster?"}
    ALT -->|"Sí (Mean-Shift / DBSCAN)"| SUST["Paku muestra alternativas equivalentes"]
    ALT -->|"No (Tela atípica / ruido -1)"| ESP["Paku advierte tela especializada y ofrece asesoría humana"]
    SUST --> DET
    ESP --> WA

    DET --> ADD["Elige metraje (1..200) y agrega al Carrito"]
    ADD --> CART["Revisa CartDrawer (edita cantidades o elimina ítems)"]
    CART --> CIERRE{"¿Cómo desea finalizar?"}
    CIERRE -->|"Opción A: Comprar ahora"| CHK["CheckoutModal: datos mínimos + consentimiento + método Sandbox"]
    CHK --> PAY{"¿Pago Sandbox aprobado?"}
    PAY -->|"Aprobado"| COMP["Muestra Comprobante + código PED-XXXX (limpia carrito)"]
    PAY -->|"Rechazado / Sin stock"| ERR["Mensaje claro (RFC 9457) sin perder carrito + reintento o WhatsApp"]
    CIERRE -->|"Opción B: Cotizar por WhatsApp"| WA["Redirige a WhatsApp con código COT-XXXX y detalle de metros"]
    WA --> HUM["Asesor de Gamarra confirma partida, tono y cierra venta"]
```

---

## 2. Flujo de Interacción por Voz con Paku (`PakuVoiceCallModal`)

```mermaid
flowchart TD
    V1["Usuario pulsa Llamada de Voz en Paku"] --> CHK{"¿Navegador soporta Web Speech API?"}
    CHK -->|"No"| UNSUP["Estado: unsupported (sugiere chat de texto)"]
    CHK -->|"Sí"| LST["Estado: listening (escucha consulta en español)"]
    LST -->|"Fin de frase"| PROC["Estado: processing (envía transcripción a api.queryAssistant)"]
    PROC -->|"Respuesta recibida"| SPK["Estado: speaking (TTS lee respuesta limpia + muestra tarjetas)"]
    PROC -->|"Error de red / micrófono"| ERR["Estado: error (opción de reintentar o escribir)"]
    SPK -->|"Abre ficha o agrega al carrito"| ACT["Ejecuta acción validada sin perder contexto"]
    SPK -->|"Sigue hablando"| LST
```
