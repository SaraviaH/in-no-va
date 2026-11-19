import { useState, type FormEvent } from "react";
import { Modal } from "./Modal";
import { Button } from "./Button";
import { api, ApiProblemError } from "../services/api";
import type { OrderResponse } from "../types/product";
import { IconClose, IconReceipt, IconSearch } from "./Icons";

interface OrderLookupModalProps {
  open: boolean;
  onClose: () => void;
  onOrderFound: (order: OrderResponse) => void;
}

export function OrderLookupModal({ open, onClose, onOrderFound }: OrderLookupModalProps) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    const clean = code.trim();
    if (!clean || loading) return;

    setLoading(true);
    setErrorMsg(null);
    try {
      const found = await api.getOrderByCode(clean);
      onOrderFound(found);
      setCode("");
    } catch (err) {
      if (err instanceof ApiProblemError) {
        setErrorMsg(err.problem.detail);
      } else {
        setErrorMsg("No pudimos consultar el pedido en este momento.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      ariaLabel="Consultar estado de pedido"
      widthClass="w-[min(460px,100%)]"
    >
      <div className="bg-[#FAF8F5]">
        <div className="px-5 py-4 bg-white border-b border-[#E6E0D6] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <IconReceipt size={17} className="text-[#8E3E27]" />
            <h2 className="font-[Fraunces] font-semibold text-[18px] text-[#171614]">
              Consultar estado de pedido
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar consulta de pedido"
            className="w-8 h-8 rounded-[8px] border border-[#E6E0D6] bg-[#FAF8F5] text-[#171614] grid place-items-center cursor-pointer hover:bg-[#EAE4DC]"
          >
            <IconClose size={16} />
          </button>
        </div>

        <form onSubmit={handleLookup} className="p-5 flex flex-col gap-3.5">
          <p className="text-[12px] text-[#5C5852] leading-relaxed">
            Ingresa el código emitido en tu comprobante (ej. <code className="bg-[#F3EFEA] px-1.5 py-0.5 rounded">PED-2026-XXXX</code>). Por privacidad, esta consulta muestra solo el estado y resumen sin exponer datos personales.
          </p>

          <label className="flex flex-col gap-1 text-[12px] font-semibold text-[#171614]">
            <span>Código de pedido</span>
            <input
              type="text"
              required
              value={code}
              onChange={e => setCode(e.target.value)}
              placeholder="PED-2026-A8F3"
              className="h-10 px-3 rounded-[8px] border border-[#D1C9BC] bg-white text-[13px] font-normal uppercase text-[#171614] focus:outline-2 focus:outline-[#8E3E27]"
            />
          </label>

          {errorMsg && (
            <div role="alert" className="bg-[#F9ECE8] border border-[#E6C5BA] text-[#74311E] rounded-[8px] p-3 text-[12px]">
              {errorMsg}
            </div>
          )}

          <Button type="submit" variant="primary" size="md" disabled={loading || !code.trim()} className="w-full">
            <IconSearch size={15} />
            <span>{loading ? "Buscando..." : "Consultar comprobante"}</span>
          </Button>
        </form>
      </div>
    </Modal>
  );
}
