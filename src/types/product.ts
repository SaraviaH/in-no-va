export type ProductCategoryId = "algodon" | "lino" | "mezclas" | "seda" | "denim" | "punto";

import type { ImageSource } from "./image";

export interface Product {
  id: string;
  nombre: string;
  descripcion: string;
  tipo: string;
  material: string; // Composición textil (ej. 100% Algodón Pima)
  color: string;
  caracteristicas: string[];
  precioReferencial: number;
  disponibilidad: "En stock" | "Pocas unidades" | "Bajo pedido";
  imagenes: ImageSource[];
  categoria: ProductCategoryId;
  usos: string[];
  destacado?: boolean;
  caracteristicaPrincipal?: string;

  // Atributos técnicos normalizados según APF2 (Iteración 1 y 2)
  gramaje?: string; // e.g. "160 g/m²"
  elasticidad?: "Alta" | "Media" | "Baja" | "Nula" | "Rígida";
  tipoTejido?: string; // e.g. "Punto Jersey", "Plano / Tafetán", "Sarga / Twill"
  lineasUso?: string[]; // e.g. ["Línea Bebé", "Pijamería", "Ropa Deportiva"]
  confirmacionPendiente?: boolean; // Señala datos sujetos a validación de taller
}

export interface Category {
  id: ProductCategoryId;
  nombre: string;
  descripcion: string;
  imagen: ImageSource;
  count?: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type StoreSectionId =
  | "inicio"
  | "categorias"
  | "catalogo"
  | "asesor-ia"
  | "como-funciona"
  | "nosotros"
  | "beneficios"
  | "contacto";

export type CatalogFilterId = "Todos" | ProductCategoryId;

export type AssistantAction =
  | { type: "navigateTo"; section: StoreSectionId; label: string }
  | { type: "scrollToSection"; sectionId: StoreSectionId; label: string }
  | { type: "filterProducts"; category: CatalogFilterId; label: string }
  | { type: "searchProducts"; query: string; label: string }
  | { type: "openProduct"; productId: string; label: string }
  | { type: "closeProduct"; label: string }
  | { type: "openCart"; label: string }
  | { type: "closeCart"; label: string }
  | {
      type: "addToCart";
      productId: string;
      quantity: number;
      label: string;
      requiresConfirmation?: boolean;
    }
  | {
      type: "clearCart";
      label: string;
      requiresConfirmation: true;
    };

export interface AssistantNavigationContext {
  currentSection: StoreSectionId;
  selectedCategory: string;
  searchQuery: string;
  activeProduct: Product | null;
  cartCount: number;
  cartTotalUnits: number;
  cartTotalPrice: number;
  cartOpen: boolean;
}

export type AssistantSource =
  | "spring-ai+ml-svm"
  | "ml-svm"
  | "java-fallback"
  | "local-fallback";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  products?: Product[];
  substitutes?: Product[];
  isOutlier?: boolean;
  confidence?: number;
  source?: AssistantSource;
  timestamp: number;
  detectedIntent?: string; // e.g. "Línea Bebé", "Prenda Fresca / Verano"
  matchedAttributes?: string[]; // e.g. ["100% Algodón", "Gramaje liviano"]
  actions?: AssistantAction[];
  pendingConfirmationAction?: AssistantAction;
  fromVoice?: boolean;
}

// ============================================================
// Contratos de Cierre Híbrido (OpenAPI 3.1 + RFC 9457)
// ============================================================

export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance?: string;
}

export type PaymentMethod = "TARJETA_SANDBOX" | "YAPE_PLIN_SANDBOX";

export type OrderStatus =
  | "PENDIENTE_PAGO"
  | "PAGADO_SIMULADO"
  | "RECHAZADO"
  | "CANCELADO";

export type PaymentStatus =
  | "PENDIENTE"
  | "APROBADO_SIMULADO"
  | "RECHAZADO_SIMULADO";

export interface CheckoutCustomer {
  nombreCompleto: string;
  correo: string;
  telefono: string;
  direccionEntrega: string;
  consentimientoDatos: boolean;
}

export interface OrderItemInput {
  productId: string;
  quantity: number;
}

export interface CreateOrderRequest {
  customer: CheckoutCustomer;
  paymentMethod: PaymentMethod;
  items: OrderItemInput[];
  /** Solo para pruebas de flujo en entorno Sandbox (no altera producción real) */
  sandboxOutcome?: "APPROVE" | "DECLINE";
}

export interface OrderPaymentSummary {
  metodoPago: PaymentMethod;
  estadoPago: PaymentStatus;
  referenciaExterna: string;
  monto: number;
  aviso?: string;
}

export interface OrderItemSummary {
  productId: string;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface OrderResponse {
  codigoPedido: string;
  estado: OrderStatus;
  total: number;
  creadoEn: string; // ISO-8601 UTC
  pago: OrderPaymentSummary;
  items: OrderItemSummary[];
  /** Indica si la respuesta provino del Backend Java real o del adaptador mock local */
  origin?: "backend" | "mock-sandbox";
}

export interface QuotationResponse {
  codigoReferencia: string;
  totalReferencial: number;
  estado: "PENDIENTE_ASESOR" | "ENVIADA_WHATSAPP" | "CERRADA" | "CANCELADA";
  creadaEn: string;
  whatsappSummary: string;
  origin?: "backend" | "mock-local";
}
