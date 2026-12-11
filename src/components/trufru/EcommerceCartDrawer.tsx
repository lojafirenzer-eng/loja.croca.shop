import { useEffect, useRef } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { formatBRL, type CartSummary } from "@/lib/cart";

interface EcommerceCartDrawerProps {
  open: boolean;
  summary: CartSummary;
  onClose: () => void;
  onUpdateQty: (id: string, qty: number) => void;
}

export function EcommerceCartDrawer({
  open,
  summary,
  onClose,
  onUpdateQty,
}: EcommerceCartDrawerProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="croca-cart-drawer-title"
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#2B1810]/55 backdrop-blur-[2px]"
        aria-hidden="true"
      />

      <aside className="relative z-10 flex h-full w-full max-w-[440px] flex-col bg-[#FAF7F2] text-[#2B1810] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#2B1810]/10 bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#D92B4B]" aria-hidden="true" />
            <h2
              id="croca-cart-drawer-title"
              className="font-display text-[20px] font-bold text-[#2B1810]"
            >
              Sua Sacola
            </h2>
            <span className="text-[13px] font-semibold tabular-nums text-[#624D45]">
              ({summary.count} {summary.count === 1 ? "item" : "itens"})
            </span>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar sacola"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#2B1810]/15 bg-[#FAF7F2] text-[#2B1810] transition-colors hover:bg-white cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Free shipping banner */}
        <div className="flex items-center gap-2 border-b border-[#15803D]/15 bg-[#ECFDF5] px-5 py-2.5 text-[12px] font-semibold text-[#15803D]">
          <Truck className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Correios Grátis liberado para todo o Brasil · Postagem em 24h úteis de SP</span>
        </div>

        {/* Cart lines */}
        <div className="flex-1 overflow-y-auto p-5">
          {summary.lines.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#2B1810]/10 bg-white text-[#624D45]">
                <ShoppingBag className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-[20px] font-bold text-[#2B1810]">
                Sua sacola está vazia
              </h3>
              <p className="mt-1.5 max-w-[30ch] text-[14px] text-[#57423A]">
                Escolha seus sabores Crocá de 250 g ou um kit com até 20% OFF para começar.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#2B1810] px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-[#432519] cursor-pointer"
              >
                Explorar sabores
              </button>
            </div>
          ) : (
            <ul className="space-y-3">
              {summary.lines.map((line) => (
                <li
                  key={line.id}
                  className="flex gap-3.5 rounded-2xl border border-[#2B1810]/10 bg-white p-3.5"
                >
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#FAF7F2] p-1.5">
                    <img
                      src={line.kit.image}
                      alt={line.kit.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-contain"
                    />
                  </div>

                  <div className="flex flex-1 flex-col justify-between min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-bold text-[#2B1810]">
                          {line.kit.title}
                        </p>
                        <p className="text-[12px] text-[#624D45]">
                          {line.kit.dose}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(line.id, 0)}
                        aria-label={`Remover ${line.kit.title}`}
                        className="p-1 text-[#624D45] hover:text-[#D92B4B] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-lg border border-[#2B1810]/15 bg-[#FAF7F2]">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(line.id, line.qty - 1)}
                          aria-label="Diminuir quantidade"
                          className="flex h-8 w-8 items-center justify-center text-[#2B1810] hover:bg-white cursor-pointer rounded-l-lg"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span className="w-8 text-center text-[13px] font-bold tabular-nums">
                          {line.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(line.id, line.qty + 1)}
                          aria-label="Aumentar quantidade"
                          className="flex h-8 w-8 items-center justify-center text-[#2B1810] hover:bg-white cursor-pointer rounded-r-lg"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <span className="text-[15px] font-extrabold tabular-nums text-[#2B1810]">
                        {formatBRL(line.kit.price * line.qty)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer totals & checkout CTA */}
        {summary.lines.length > 0 && (
          <div className="border-t border-[#2B1810]/10 bg-white p-5 space-y-4">
            <div className="space-y-1.5 text-[14px] tabular-nums">
              <div className="flex items-center justify-between text-[#57423A]">
                <span>Subtotal</span>
                <span className="font-semibold text-[#2B1810]">
                  {formatBRL(summary.subtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#15803D]">
                <span>Frete Correios</span>
                <span className="font-bold">Grátis</span>
              </div>
              <div className="flex items-baseline justify-between border-t border-[#2B1810]/10 pt-2.5 text-[#2B1810]">
                <span className="font-bold text-[15px]">Total</span>
                <div className="text-right">
                  <span className="block text-[20px] font-extrabold leading-none">
                    {formatBRL(summary.total)}
                  </span>
                  <span className="text-[12px] text-[#624D45]">
                    ou até 5x de {formatBRL(summary.installment)} sem juros
                  </span>
                </div>
              </div>
            </div>

            <Link
              to="/checkout"
              onClick={onClose}
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#D92B4B] px-5 py-3.5 text-[15px] font-bold text-white shadow-[0_8px_20px_-6px_rgba(217,43,75,0.4)] transition-colors hover:bg-[#BE1F3D]"
            >
              <span>Finalizar Pedido</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#624D45]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
              <span>Pix ou cartão em até 5x pelo mesmo preço · Garantia 7 dias (CDC)</span>
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
