import { useState } from "react";
import { Modal } from "./Modal";
import { Button } from "./Button";
import type { OrderResponse } from "../types/product";
import { IconCheck, IconClose, IconReceipt, IconShieldCheck } from "./Icons";

interface OrderReceiptModalProps {
  order: OrderResponse | null;
  onClose: () => void;
}

const PAYMENT_LABEL: Record<OrderResponse["pago"]["metodoPago"], string> = {
  YAPE_PLIN_SANDBOX: "Yape / Plin QR (Sandbox)",
  TARJETA_SANDBOX: "Tarjeta Crédito / Débito (Sandbox)",
};

export function OrderReceiptModal({ order, onClose }: OrderReceiptModalProps) {
  const [copied, setCopied] = useState(false);

  if (!order) return null;

  const formattedDate = new Date(order.creadoEn).toLocaleString("es-PE", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(order.codigoPedido);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <Modal
      open={Boolean(order)}
      onClose={onClose}
      ariaLabel={`Comprobante de pedido ${order.codigoPedido}`}
      widthClass="w-[min(560px,100%)]"
    >
      <div className="bg-[#FAF8F5]">
        {/* Cabecera */}
        <div className="px-5 py-4 bg-[#1C332D] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-white/15 grid place-items-center shrink-0">
              <IconCheck size={20} />
            </span>
            <div>
              <div className="text-[11px] uppercase tracking-[0.06em] text-[#C8DBD0] font-semibold">
                Pedido registrado correctamente
              </div>
              <h2 className="font-[Fraunces] text-[20px] font-semibold leading-tight">
                {order.codigoPedido}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar comprobante"
            className="w-8 h-8 rounded-[8px] bg-white/10 text-white grid place-items-center cursor-pointer hover:bg-white/20 transition-colors"
          >
            <IconClose size={16} />
          </button>
        </div>

        {/* Contenido */}
        <div className="p-5 sm:p-6 flex flex-col gap-4">
          <div className="bg-white border border-[#E6E0D6] rounded-[12px] p-4 flex flex-col gap-2 text-[12px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#5C5852]">Estado del pedido</span>
              <span className="font-bold text-[11px] px-2.5 py-0.5 rounded-full bg-[#EBF2EE] text-[#1C332D] border border-[#C8DBD0]">
                {order.estado}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#5C5852]">Método de pago</span>
              <strong className="text-[#171614]">{PAYMENT_LABEL[order.pago.metodoPago]}</strong>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#5C5852]">Referencia de transacción</span>
              <code className="text-[11px] bg-[#F3EFEA] px-2 py-0.5 rounded-[5px] text-[#171614]">
                {order.pago.referenciaExterna}
              </code>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#5C5852]">Fecha y hora</span>
              <span className="text-[#171614] tabular-nums">{formattedDate}</span>
            </div>
            {order.origin === "mock-sandbox" && (
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#F3EFEA]">
                <span className="text-[#5C5852]">Modo de ejecución</span>
                <span className="text-[11px] font-semibold text-[#6E4F10]">
                  Mock Sandbox Local (listo para Backend Java)
                </span>
              </div>
            )}
          </div>

          <div className="bg-white border border-[#E6E0D6] rounded-[12px] p-4 flex flex-col gap-2.5">
            <div className="flex items-center gap-1.5 text-[12px] font-bold text-[#171614]">
              <IconReceipt size={14} />
              <span>Detalle de telas</span>
            </div>
            {order.items.map(it => (
              <div
                key={it.productId}
                className="flex items-center justify-between gap-2 text-[12px] pb-2 border-b border-[#F3EFEA] last:border-b-0 last:pb-0 tabular-nums"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-[#171614] truncate">{it.nombre}</div>
                  <div className="text-[11px] text-[#5C5852]">
                    {it.cantidad} m × S/ {it.precioUnitario.toFixed(2)}
                  </div>
                </div>
                <strong className="text-[#171614] shrink-0">S/ {it.subtotal.toFixed(2)}</strong>
              </div>
            ))}
            <div className="pt-2 border-t border-[#E6E0D6] flex items-baseline justify-between tabular-nums">
              <span className="font-bold text-[13px] text-[#171614]">Total confirmado</span>
              <span className="font-bold text-[20px] text-[#8E3E27]">S/ {order.total.toFixed(2)}</span>
            </div>
          </div>

          {order.pago.aviso && (
            <div className="flex items-start gap-2 bg-[#FBF3E4] border border-[#E8D5B0] rounded-[10px] p-3 text-[11px] text-[#6E4F10] leading-relaxed">
              <IconShieldCheck size={15} className="shrink-0 mt-0.5" />
              <span>{order.pago.aviso}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5">
            <Button variant="outline" size="md" onClick={handleCopyCode} className="flex-1">
              {copied ? "Código copiado" : "Copiar código de seguimiento"}
            </Button>
            <Button variant="primary" size="md" onClick={onClose} className="flex-1">
              Seguir explorando
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
