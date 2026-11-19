import { useEffect, useRef, useState, type FormEvent } from "react";
import { Modal } from "./Modal";
import { Button } from "./Button";
import { useCart } from "../hooks/useCart";
import { api, ApiProblemError, generateIdempotencyKey } from "../services/api";
import type { OrderResponse, PaymentMethod } from "../types/product";
import {
  IconClose,
  IconCreditCard,
  IconShieldCheck,
  IconWhatsApp,
} from "./Icons";

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
  onOrderConfirmed: (order: OrderResponse) => void;
}

export function CheckoutModal({ open, onClose, onOrderConfirmed }: CheckoutModalProps) {
  const { items, total, totalUnits, whatsappLink } = useCart();

  const [nombreCompleto, setNombreCompleto] = useState("");
  const [correo, setCorreo] = useState("");
  const [telefono, setTelefono] = useState("");
  const [direccionEntrega, setDireccionEntrega] = useState("");
  const [consentimientoDatos, setConsentimientoDatos] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("YAPE_PLIN_SANDBOX");
  const [sandboxOutcome, setSandboxOutcome] = useState<"APPROVE" | "DECLINE">("APPROVE");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorTitle, setErrorTitle] = useState<string | null>(null);

  // Idempotency-Key estable por combinación carrito + escenario Sandbox
  const idempotencyKeyRef = useRef<string>(generateIdempotencyKey());
  const cartSignature = items.map(i => `${i.product.id}:${i.quantity}`).join("|");

  useEffect(() => {
    if (open) {
      idempotencyKeyRef.current = generateIdempotencyKey();
    }
  }, [open, cartSignature, sandboxOutcome]);

  const handleClose = () => {
    setErrorMsg(null);
    setErrorTitle(null);
    onClose();
  };

  const handleSelectOutcome = (outcome: "APPROVE" | "DECLINE") => {
    setSandboxOutcome(outcome);
    setErrorMsg(null);
    setErrorTitle(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (items.length === 0 || submitting) return;

    setSubmitting(true);
    setErrorMsg(null);
    setErrorTitle(null);

    try {
      const order = await api.createOrder(
        {
          customer: {
            nombreCompleto: nombreCompleto.trim(),
            correo: correo.trim(),
            telefono: telefono.trim(),
            direccionEntrega: direccionEntrega.trim(),
            consentimientoDatos,
          },
          paymentMethod,
          items: items.map(it => ({
            productId: it.product.id,
            quantity: it.quantity,
          })),
          sandboxOutcome,
        },
        idempotencyKeyRef.current
      );
      onOrderConfirmed(order);
    } catch (err) {
      if (err instanceof ApiProblemError) {
        setErrorTitle(err.problem.title);
        setErrorMsg(err.problem.detail);
      } else {
        setErrorTitle("No pudimos procesar el pedido");
        setErrorMsg("Ocurrió un error inesperado. Tu carrito sigue intacto; intenta de nuevo o cotiza por WhatsApp.");
      }
      // Renovamos clave tras rechazo explícito para permitir un reintento limpio
      idempotencyKeyRef.current = generateIdempotencyKey();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      ariaLabel="Checkout directo Kotton Kids (Sandbox)"
      widthClass="w-[min(760px,100%)]"
    >
      <div className="bg-[#FAF8F5]">
        {/* Cabecera */}
        <div className="px-5 py-4 bg-white border-b border-[#E6E0D6] flex items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-[#8E3E27]">
              <IconCreditCard size={13} />
              <span>Compra directa · Entorno Sandbox</span>
            </div>
            <h2 className="font-[Fraunces] font-semibold text-[21px] text-[#171614] leading-tight mt-0.5">
              Confirmar pedido en línea
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar checkout"
            className="w-9 h-9 rounded-[8px] border border-[#E6E0D6] bg-[#FAF8F5] text-[#171614] grid place-items-center cursor-pointer hover:bg-[#EAE4DC] transition-colors"
          >
            <IconClose size={17} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-[1.2fr_0.85fr] gap-5">
          {/* Columna izquierda: Datos de entrega y pago sandbox */}
          <div className="flex flex-col gap-4">
            {errorMsg && (
              <div
                role="alert"
                className="bg-[#F9ECE8] border border-[#E6C5BA] text-[#74311E] rounded-[10px] p-3.5 text-[12px] leading-relaxed"
              >
                <div className="font-bold text-[13px]">{errorTitle ?? "Atención"}</div>
                <p className="mt-0.5">{errorMsg}</p>
              </div>
            )}

            <div className="bg-white border border-[#E6E0D6] rounded-[12px] p-4 flex flex-col gap-3">
              <h3 className="text-[13px] font-bold text-[#171614]">
                1. Datos mínimos de entrega y comprobante
              </h3>

              <label className="flex flex-col gap-1 text-[12px] font-semibold text-[#171614]">
                <span>Nombre completo o taller</span>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={nombreCompleto}
                  onChange={e => setNombreCompleto(e.target.value)}
                  placeholder="Ej. Taller Textil San Martín / Lucía Quispe"
                  className="h-10 px-3 rounded-[8px] border border-[#D1C9BC] bg-[#FAF8F5] text-[13px] font-normal text-[#171614] focus:outline-2 focus:outline-[#8E3E27]"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-[12px] font-semibold text-[#171614]">
                  <span>Correo electrónico</span>
                  <input
                    type="email"
                    required
                    maxLength={160}
                    value={correo}
                    onChange={e => setCorreo(e.target.value)}
                    placeholder="correo@ejemplo.pe"
                    className="h-10 px-3 rounded-[8px] border border-[#D1C9BC] bg-[#FAF8F5] text-[13px] font-normal text-[#171614] focus:outline-2 focus:outline-[#8E3E27]"
                  />
                </label>

                <label className="flex flex-col gap-1 text-[12px] font-semibold text-[#171614]">
                  <span>Teléfono / WhatsApp</span>
                  <input
                    type="tel"
                    required
                    minLength={7}
                    maxLength={24}
                    value={telefono}
                    onChange={e => setTelefono(e.target.value)}
                    placeholder="+51 999 000 111"
                    className="h-10 px-3 rounded-[8px] border border-[#D1C9BC] bg-[#FAF8F5] text-[13px] font-normal text-[#171614] focus:outline-2 focus:outline-[#8E3E27]"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1 text-[12px] font-semibold text-[#171614]">
                <span>Dirección de entrega o recojo en Gamarra</span>
                <input
                  type="text"
                  required
                  minLength={5}
                  maxLength={250}
                  value={direccionEntrega}
                  onChange={e => setDireccionEntrega(e.target.value)}
                  placeholder="Jr. Gamarra 450, La Victoria, Lima (o Recojo en tienda)"
                  className="h-10 px-3 rounded-[8px] border border-[#D1C9BC] bg-[#FAF8F5] text-[13px] font-normal text-[#171614] focus:outline-2 focus:outline-[#8E3E27]"
                />
              </label>

              <label className="flex items-start gap-2.5 text-[11px] text-[#5C5852] leading-relaxed cursor-pointer pt-1">
                <input
                  type="checkbox"
                  required
                  checked={consentimientoDatos}
                  onChange={e => setConsentimientoDatos(e.target.checked)}
                  className="mt-0.5 accent-[#8E3E27] w-4 h-4 shrink-0 cursor-pointer"
                />
                <span>
                  Autorizo el uso mínimo de estos datos exclusivamente para gestionar mi pedido y comprobante. Mis datos personales nunca se comparten con los modelos de IA.
                </span>
              </label>
            </div>

            {/* Selección de método Sandbox */}
            <div className="bg-white border border-[#E6E0D6] rounded-[12px] p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[13px] font-bold text-[#171614]">
                  2. Método de pago (Pasarela Sandbox)
                </h3>
                <span className="text-[10px] font-bold uppercase tracking-[0.05em] px-2 py-0.5 rounded-[5px] bg-[#FBF3E4] text-[#6E4F10] border border-[#E8D5B0]">
                  Sin cobro real
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("YAPE_PLIN_SANDBOX")}
                  className={`text-left p-3 rounded-[10px] border cursor-pointer transition-colors ${
                    paymentMethod === "YAPE_PLIN_SANDBOX"
                      ? "bg-[#EBF2EE] border-[#1C332D] text-[#171614]"
                      : "bg-[#FAF8F5] border-[#E6E0D6] text-[#5C5852] hover:border-[#D1C9BC]"
                  }`}
                >
                  <div className="font-bold text-[12px] text-[#171614]">Yape / Plin QR (Sandbox)</div>
                  <div className="text-[11px] mt-0.5">Confirmación inmediata simulada</div>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod("TARJETA_SANDBOX")}
                  className={`text-left p-3 rounded-[10px] border cursor-pointer transition-colors ${
                    paymentMethod === "TARJETA_SANDBOX"
                      ? "bg-[#EBF2EE] border-[#1C332D] text-[#171614]"
                      : "bg-[#FAF8F5] border-[#E6E0D6] text-[#5C5852] hover:border-[#D1C9BC]"
                  }`}
                >
                  <div className="font-bold text-[12px] text-[#171614]">Tarjeta Crédito / Débito</div>
                  <div className="text-[11px] mt-0.5">Prueba segura sin ingresar PAN/CVV</div>
                </button>
              </div>

              <div className="flex items-start gap-2 bg-[#FAF8F5] border border-[#E6E0D6] rounded-[8px] p-2.5 text-[11px] text-[#5C5852]">
                <IconShieldCheck size={15} className="text-[#1C332D] shrink-0 mt-0.5" />
                <span>
                  Higiene PCI-DSS (RN-009): nunca solicitamos ni almacenamos números reales de tarjeta ni CVV. El puerto de pagos está listo para conectar Culqi o Mercado Pago en producción.
                </span>
              </div>

              {/* Control discreto para demostrar flujo aprobado vs rechazado en sustentación */}
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E6E0D6] text-[11px] text-[#5C5852]">
                <span>Escenario de prueba Sandbox:</span>
                <div className="inline-flex rounded-[6px] border border-[#D1C9BC] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => handleSelectOutcome("APPROVE")}
                    className={`px-2.5 py-1 font-semibold cursor-pointer ${
                      sandboxOutcome === "APPROVE"
                        ? "bg-[#1C332D] text-white"
                        : "bg-white text-[#5C5852]"
                    }`}
                  >
                    Aprobar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectOutcome("DECLINE")}
                    className={`px-2.5 py-1 font-semibold cursor-pointer ${
                      sandboxOutcome === "DECLINE"
                        ? "bg-[#8E3E27] text-white"
                        : "bg-white text-[#5C5852]"
                    }`}
                  >
                    Simular rechazo
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Columna derecha: Resumen de pedido */}
          <div className="flex flex-col gap-3.5">
            <div className="bg-white border border-[#E6E0D6] rounded-[12px] p-4 flex flex-col gap-3">
              <h3 className="text-[13px] font-bold text-[#171614]">Resumen del pedido</h3>

              <div className="flex flex-col gap-2 max-h-[220px] overflow-y-auto pr-1">
                {items.map(it => (
                  <div
                    key={it.product.id}
                    className="flex items-start justify-between gap-2 text-[12px] pb-2 border-b border-[#F3EFEA] last:border-b-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#171614] truncate">{it.product.nombre}</div>
                      <div className="text-[11px] text-[#5C5852] tabular-nums">
                        {it.quantity} m × S/ {it.product.precioReferencial.toFixed(2)}
                      </div>
                    </div>
                    <strong className="text-[#171614] tabular-nums shrink-0">
                      S/ {(it.product.precioReferencial * it.quantity).toFixed(2)}
                    </strong>
                  </div>
                ))}
              </div>

              <div className="border-t border-[#E6E0D6] pt-3 flex flex-col gap-1.5 text-[12px] tabular-nums">
                <div className="flex justify-between text-[#5C5852]">
                  <span>Metraje total</span>
                  <strong className="text-[#171614]">{totalUnits} m</strong>
                </div>
                <div className="flex justify-between items-baseline pt-1">
                  <span className="font-bold text-[#171614] text-[13px]">Total a pagar</span>
                  <span className="font-bold text-[22px] text-[#8E3E27]">S/ {total.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={submitting || items.length === 0}
              className="w-full"
            >
              <IconCreditCard size={17} />
              <span>{submitting ? "Procesando pedido..." : "Pagar y confirmar (Sandbox)"}</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => window.open(whatsappLink, "_blank")}
              className="w-full"
            >
              <IconWhatsApp size={15} />
              <span>Prefiero cotizar por WhatsApp</span>
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
