/**
 * Adaptador Mock Local (Contract-First) que emula las respuestas exactas de:
 * - Backend Java Core (/api/v1/quotations, /api/v1/orders, /api/v1/orders/{codigo})
 * - Backend Python ML (clusters Mean-Shift/DBSCAN y detección de telas atípicas)
 *
 * Permite desarrollar, demostrar y probar el frontend completo hoy, y pasar al backend real
 * sin modificar un solo componente React.
 */
import { products } from "../data/products";
import { siteConfig } from "../config/site";
import type {
  CreateOrderRequest,
  OrderItemInput,
  OrderItemSummary,
  OrderResponse,
  Product,
  QuotationResponse,
} from "../types/product";
import { ApiProblemError } from "./httpClient";

const ORDERS_STORAGE_KEY = "kotton:mock:orders:v1";
const STOCK_STORAGE_KEY = "kotton:mock:stock:v1";

/**
 * Agrupamientos simulados coherentes con las propiedades físicas reales de products.ts
 * (gramaje, precio referencial y elasticidad) siguiendo el diseño de Mean-Shift + DBSCAN:
 * - Cluster 0: Algodones / Punto confortables (p-01, p-03, p-06, p-07)
 * - Cluster 1: Linos frescos de verano (p-02, p-08)
 * - Ruido (-1 / Atípicas en DBSCAN): p-04 (Denim pesado 340 g/m²) y p-05 (Seda 85 g/m², S/ 89.90)
 */
const MOCK_ML_CLUSTERS: Record<
  string,
  { meanShiftCluster: number; dbscanCluster: number; isOutlier: boolean; substitutes: string[] }
> = {
  "p-01": { meanShiftCluster: 0, dbscanCluster: 0, isOutlier: false, substitutes: ["p-07", "p-03", "p-06"] },
  "p-02": { meanShiftCluster: 1, dbscanCluster: 1, isOutlier: false, substitutes: ["p-08", "p-01"] },
  "p-03": { meanShiftCluster: 0, dbscanCluster: 0, isOutlier: false, substitutes: ["p-06", "p-01"] },
  "p-04": { meanShiftCluster: 2, dbscanCluster: -1, isOutlier: true, substitutes: [] },
  "p-05": { meanShiftCluster: 3, dbscanCluster: -1, isOutlier: true, substitutes: [] },
  "p-06": { meanShiftCluster: 0, dbscanCluster: 0, isOutlier: false, substitutes: ["p-03", "p-01"] },
  "p-07": { meanShiftCluster: 0, dbscanCluster: 0, isOutlier: false, substitutes: ["p-01", "p-08"] },
  "p-08": { meanShiftCluster: 1, dbscanCluster: 1, isOutlier: false, substitutes: ["p-02", "p-07"] },
};

const INITIAL_MOCK_STOCK: Record<string, number> = {
  "p-01": 120,
  "p-02": 18, // Pocas unidades — útil para probar error 409 si piden > 18m
  "p-03": 95,
  "p-04": 80,
  "p-05": 12, // Bajo pedido
  "p-06": 110,
  "p-07": 140,
  "p-08": 75,
};

function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

function randomCode(prefix: string): string {
  const year = new Date().getFullYear();
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}-${year}-${suffix}`;
}

function readStockMap(): Record<string, number> {
  if (typeof window === "undefined") return { ...INITIAL_MOCK_STOCK };
  try {
    const raw = window.localStorage.getItem(STOCK_STORAGE_KEY);
    if (!raw) return { ...INITIAL_MOCK_STOCK };
    return { ...INITIAL_MOCK_STOCK, ...(JSON.parse(raw) as Record<string, number>) };
  } catch {
    return { ...INITIAL_MOCK_STOCK };
  }
}

function writeStockMap(stock: Record<string, number>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STOCK_STORAGE_KEY, JSON.stringify(stock));
  } catch {
    // Ignore private mode / quota errors
  }
}

interface StoredMockOrder {
  idempotencyKey?: string;
  order: OrderResponse;
}

function readStoredOrders(): StoredMockOrder[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredMockOrder[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredOrders(entries: StoredMockOrder[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(entries.slice(0, 30)));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Calcula sustitutos e indicador de tela atípica (ruido DBSCAN -1) a partir de los productos recomendados.
 */
export function computeMockMlInsights(recommendedProducts?: Product[]): {
  substitutes: Product[];
  isOutlier: boolean;
  confidence?: number;
} {
  if (!recommendedProducts || recommendedProducts.length === 0) {
    return { substitutes: [], isOutlier: false };
  }

  const primary = recommendedProducts[0];
  const meta = MOCK_ML_CLUSTERS[primary.id];
  if (!meta) {
    return { substitutes: [], isOutlier: false };
  }

  const shownIds = new Set(recommendedProducts.map(p => p.id));
  const substitutes = meta.substitutes
    .filter(id => !shownIds.has(id))
    .map(id => products.find(p => p.id === id))
    .filter((p): p is Product => Boolean(p))
    .slice(0, 2);

  return {
    substitutes,
    isOutlier: meta.isOutlier,
    confidence: meta.isOutlier ? 0.84 : 0.91,
  };
}

export function mockGetStockForProduct(productId: string): number {
  return readStockMap()[productId] ?? 50;
}

/**
 * Emula POST /api/v1/quotations respetando RN-001, RN-002 y RN-003.
 */
export function mockCreateQuotation(items: OrderItemInput[]): QuotationResponse {
  if (!items.length) {
    throw new ApiProblemError({
      type: "https://kottonkids.pe/errors/carrito-vacio",
      title: "Lista de cotización vacía",
      status: 400,
      detail: "Debes incluir al menos una tela para generar una cotización.",
      instance: "/api/v1/quotations",
    });
  }

  const resolved: { product: Product; quantity: number }[] = [];
  for (const item of items) {
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 200) {
      throw new ApiProblemError({
        type: "https://kottonkids.pe/errors/cantidad-invalida",
        title: "Cantidad fuera de rango permitido",
        status: 400,
        detail: "La cantidad por tela debe ser un entero entre 1 y 200 metros (RN-002).",
        instance: "/api/v1/quotations",
      });
    }
    const product = products.find(p => p.id === item.productId);
    if (!product) {
      throw new ApiProblemError({
        type: "https://kottonkids.pe/errors/tela-no-encontrada",
        title: "Tela no encontrada",
        status: 404,
        detail: `La tela ${item.productId} no existe en el catálogo vigente (RN-001).`,
        instance: "/api/v1/quotations",
      });
    }
    resolved.push({ product, quantity: item.quantity });
  }

  const codigoReferencia = randomCode("COT");
  const totalReferencial = roundMoney(
    resolved.reduce((acc, row) => acc + row.product.precioReferencial * row.quantity, 0)
  );
  const lines = resolved.map(
    row =>
      `• ${row.product.nombre}: ${row.quantity} ${row.quantity === 1 ? "metro" : "metros"} (S/ ${row.product.precioReferencial.toFixed(2)} c/m)`
  );
  const whatsappSummary = [
    siteConfig.whatsapp.quotationIntro,
    `Código de cotización: ${codigoReferencia}`,
    "",
    ...lines,
    "",
    `Total referencial: S/ ${totalReferencial.toFixed(2)}`,
    "",
    siteConfig.whatsapp.quotationOutro,
  ].join("\n");

  return {
    codigoReferencia,
    totalReferencial,
    estado: "PENDIENTE_ASESOR",
    creadaEn: new Date().toISOString(),
    whatsappSummary,
    origin: "mock-local",
  };
}

/**
 * Emula POST /api/v1/orders respetando RN-001, RN-002, RN-003, RN-007, RN-008 y RN-009.
 * Nunca recibe ni almacena PAN/CVV; verifica stock e idempotencia.
 */
export function mockCreateOrder(
  request: CreateOrderRequest,
  idempotencyKey?: string
): OrderResponse {
  const existing = readStoredOrders();
  if (idempotencyKey) {
    const duplicate = existing.find(e => e.idempotencyKey === idempotencyKey);
    if (duplicate) {
      return duplicate.order;
    }
  }

  const { customer, paymentMethod, items, sandboxOutcome = "APPROVE" } = request;
  if (
    !customer.nombreCompleto.trim() ||
    !customer.correo.includes("@") ||
    customer.telefono.trim().length < 7 ||
    customer.direccionEntrega.trim().length < 5
  ) {
    throw new ApiProblemError({
      type: "https://kottonkids.pe/errors/datos-cliente-invalidos",
      title: "Datos de entrega incompletos",
      status: 400,
      detail: "Completa nombre, correo válido, teléfono y dirección de entrega para continuar.",
      instance: "/api/v1/orders",
    });
  }

  if (!customer.consentimientoDatos) {
    throw new ApiProblemError({
      type: "https://kottonkids.pe/errors/consentimiento-requerido",
      title: "Consentimiento de datos requerido",
      status: 400,
      detail: "Debes aceptar el uso mínimo de tus datos para emitir el comprobante y entrega (RN-007).",
      instance: "/api/v1/orders",
    });
  }

  if (!items.length) {
    throw new ApiProblemError({
      type: "https://kottonkids.pe/errors/carrito-vacio",
      title: "Carrito vacío",
      status: 400,
      detail: "Agrega al menos una tela antes de confirmar tu compra.",
      instance: "/api/v1/orders",
    });
  }

  const stock = readStockMap();
  const resolvedItems: OrderItemSummary[] = [];

  for (const item of items) {
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 200) {
      throw new ApiProblemError({
        type: "https://kottonkids.pe/errors/cantidad-invalida",
        title: "Cantidad fuera de rango permitido",
        status: 400,
        detail: "Cada tela debe solicitarse entre 1 y 200 metros (RN-002).",
        instance: "/api/v1/orders",
      });
    }
    const product = products.find(p => p.id === item.productId);
    if (!product) {
      throw new ApiProblemError({
        type: "https://kottonkids.pe/errors/tela-no-encontrada",
        title: "Tela no encontrada",
        status: 404,
        detail: `La tela ${item.productId} no existe en el catálogo vigente (RN-001).`,
        instance: "/api/v1/orders",
      });
    }

    const available = stock[product.id] ?? 0;
    if (item.quantity > available) {
      throw new ApiProblemError({
        type: "https://kottonkids.pe/errors/stock-insuficiente",
        title: "Stock insuficiente para completar el pedido",
        status: 409,
        detail: `La tela "${product.nombre}" cuenta actualmente con ${available} m disponibles en modo Sandbox (solicitaste ${item.quantity} m). Ajusta el metraje o cotiza lote especial por WhatsApp.`,
        instance: "/api/v1/orders",
      });
    }

    const subtotal = roundMoney(product.precioReferencial * item.quantity);
    resolvedItems.push({
      productId: product.id,
      nombre: product.nombre,
      cantidad: item.quantity,
      precioUnitario: product.precioReferencial,
      subtotal,
    });
  }

  // Simulación de rechazo de pasarela (no descuenta stock)
  if (sandboxOutcome === "DECLINE") {
    throw new ApiProblemError({
      type: "https://kottonkids.pe/errors/pago-rechazado-sandbox",
      title: "Pago rechazado en pasarela Sandbox",
      status: 402,
      detail:
        "La simulación de pago fue rechazada (escenario de prueba). Tu carrito y el stock permanecen intactos; intenta nuevamente o cotiza por WhatsApp.",
      instance: "/api/v1/orders",
    });
  }

  // Descuento atómico simulado de stock
  for (const row of resolvedItems) {
    stock[row.productId] = Math.max(0, (stock[row.productId] ?? 0) - row.cantidad);
  }
  writeStockMap(stock);

  const total = roundMoney(resolvedItems.reduce((acc, row) => acc + row.subtotal, 0));
  const codigoPedido = randomCode("PED");
  const referenciaExterna = `SBX-${Math.random().toString(16).slice(2, 10).toUpperCase()}`;

  // Nunca guardamos PII del cliente en el objeto público del comprobante (RN-007)
  const order: OrderResponse = {
    codigoPedido,
    estado: "PAGADO_SIMULADO",
    total,
    creadoEn: new Date().toISOString(),
    pago: {
      metodoPago: paymentMethod,
      estadoPago: "APROBADO_SIMULADO",
      referenciaExterna,
      monto: total,
      aviso: "Pago procesado en entorno Sandbox (sin cargo financiero real · listo para conectar pasarela).",
    },
    items: resolvedItems,
    origin: "mock-sandbox",
  };

  writeStoredOrders([{ idempotencyKey, order }, ...existing]);
  return order;
}

/**
 * Emula GET /api/v1/orders/{codigoPedido} sin exponer PII del comprador.
 */
export function mockGetOrderByCode(codigoPedido: string): OrderResponse {
  const clean = codigoPedido.trim().toUpperCase();
  const found = readStoredOrders().find(e => e.order.codigoPedido.toUpperCase() === clean);
  if (!found) {
    throw new ApiProblemError({
      type: "https://kottonkids.pe/errors/pedido-no-encontrado",
      title: "Pedido no encontrado",
      status: 404,
      detail: `No se encontró ningún pedido con el código "${clean}". Verifica el código emitido en tu comprobante.`,
      instance: `/api/v1/orders/${encodeURIComponent(clean)}`,
    });
  }
  return found.order;
}
