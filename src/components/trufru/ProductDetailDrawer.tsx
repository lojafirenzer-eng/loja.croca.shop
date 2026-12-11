import { useEffect, useRef, useState } from "react";
import {
  Check,
  Leaf,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  X,
} from "lucide-react";
import { formatBRL, isValidCep } from "@/lib/cart";
import type { StorefrontProduct } from "@/lib/trufru-hyper-dried";

interface ProductDetailDrawerProps {
  product: StorefrontProduct | null;
  onClose: () => void;
  onAddToCart: (productId: string, qty: number) => void;
}

export function ProductDetailDrawer({
  product,
  onClose,
  onAddToCart,
}: ProductDetailDrawerProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const [qty, setQty] = useState(1);
  const [cepInput, setCepInput] = useState("");
  const [cepResult, setCepResult] = useState<string | null>(null);

  useEffect(() => {
    if (!product) return;
    setQty(1);
    setCepResult(null);
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [product, onClose]);

  if (!product) {
    return null;
  }

  const totalForQty = product.price * qty;
  const installmentValue = totalForQty / 5;

  function handleCheckCep() {
    if (!isValidCep(cepInput)) {
      setCepResult("Digite um CEP válido com 8 números (ex.: 03045-000).");
      return;
    }
    setCepResult(
      "Correios Grátis disponível para o seu CEP (despacho de São Paulo – SP em até 24h úteis). Opções SEDEX e Expresso no checkout.",
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="croca-drawer-title"
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#2B1810]/55 backdrop-blur-[2px] transition-opacity"
        aria-hidden="true"
      />

      <aside className="relative z-10 flex h-full w-full max-w-[520px] flex-col overflow-y-auto bg-[#FAF7F2] text-[#2B1810] shadow-2xl">
        {/* Top bar */}
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-[#2B1810]/10 bg-[#FAF7F2]/95 px-6 py-4 backdrop-blur-md">
          <div className="min-w-0">
            <p
              className="text-[12px] font-semibold tracking-[0.06em] uppercase"
              style={{
                color:
                  product.accentHex === "#C99A00"
                    ? "#947000"
                    : product.accentHex,
              }}
            >
              Crocá · {product.category}
            </p>
            <h2
              id="croca-drawer-title"
              className="truncate font-display text-[20px] font-bold text-[#2B1810]"
            >
              {product.name}
            </h2>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes do produto"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#2B1810]/15 bg-white text-[#2B1810] transition-transform duration-150 hover:scale-105 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 p-6">
          {/* Dual Product + Cross-section Gallery */}
          <div
            className="grid grid-cols-2 gap-3 rounded-2xl border border-[#2B1810]/10 p-3"
            style={{ backgroundColor: product.softBgHex }}
          >
            <div className="aspect-square overflow-hidden rounded-xl bg-white p-2">
              <img
                src={product.image}
                alt={product.imageAlt}
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="aspect-square overflow-hidden rounded-xl bg-white">
              <img
                src={product.macroImage}
                alt={`Detalhe interno do morango liofilizado ${product.shortTitle}`}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          {/* Contiguous Purchase Module */}
          <div className="rounded-2xl border border-[#2B1810]/10 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
              <div className="inline-flex items-center gap-1.5 font-bold tabular-nums text-[#2B1810]">
                <Star
                  className="h-4 w-4 fill-[#F4C430] text-[#D99B00]"
                  aria-hidden="true"
                />
                <span>{product.rating.toFixed(1)}</span>
                <span className="font-normal text-[#624D45]">
                  ({product.reviewCount} avaliações)
                </span>
              </div>
              <span className="font-semibold text-[#624D45]">
                Pacote selado · {product.weight}
              </span>
            </div>

            {product.isZeroVegan && (
              <p className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-[#15803D]/25 bg-[#ECFDF5] px-2.5 py-1 text-[12px] font-bold text-[#15803D]">
                <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
                Zero Adição de Açúcar &amp; 100% Vegano
              </p>
            )}

            <div className="mt-4 flex items-baseline justify-between gap-3 tabular-nums">
              <div>
                <p className="text-[28px] font-extrabold leading-none text-[#2B1810]">
                  {formatBRL(totalForQty)}
                </p>
                <p className="mt-1 text-[13px] text-[#57423A]">
                  Mesmo preço no Pix ou em até 5x de {formatBRL(installmentValue)} sem juros
                </p>
              </div>

              <div className="inline-flex items-center rounded-xl border border-[#2B1810]/15 bg-[#FAF7F2]">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Diminuir quantidade"
                  className="h-10 w-10 text-[16px] font-bold text-[#2B1810] hover:bg-white rounded-l-xl cursor-pointer"
                >
                  −
                </button>
                <span className="w-8 text-center text-[14px] font-bold tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(10, q + 1))}
                  aria-label="Aumentar quantidade"
                  className="h-10 w-10 text-[16px] font-bold text-[#2B1810] hover:bg-white rounded-r-xl cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onAddToCart(product.id, qty);
                onClose();
              }}
              className="mt-4 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#D92B4B] px-5 py-3.5 text-[15px] font-bold text-white transition-colors hover:bg-[#BE1F3D] cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>Adicionar à Sacola · {formatBRL(totalForQty)}</span>
            </button>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#15803D] font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                Correios Grátis para todo o Brasil
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#57423A]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
                Garantia 7 dias (CDC)
              </span>
            </div>
          </div>

          {/* Description + Sensory meters */}
          <div>
            <p className="text-[15px] leading-relaxed text-[#57423A]">
              {product.description}
            </p>
            <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl border border-[#2B1810]/10 bg-white p-4">
              <SensoryMeter label="Crocância" value={product.crunch} accentHex={product.accentHex} />
              <SensoryMeter label="Doçura" value={product.sweetness} accentHex={product.accentHex} />
              <SensoryMeter label="Acidez" value={product.tartness} accentHex={product.accentHex} />
            </div>
          </div>

          {/* CEP Shipping check */}
          <div className="rounded-2xl border border-[#2B1810]/10 bg-white p-5">
            <h3 className="text-[14px] font-bold text-[#2B1810]">
              Calcular entrega para seu CEP
            </h3>
            <div className="mt-2.5 flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                value={cepInput}
                onChange={(e) => setCepInput(e.target.value)}
                placeholder="00000-000"
                className="h-11 flex-1 rounded-xl border border-[#2B1810]/15 bg-[#FAF7F2] px-3.5 text-[14px] text-[#2B1810] focus:border-[#D92B4B] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCheckCep}
                className="h-11 rounded-xl bg-[#2B1810] px-4 text-[13px] font-semibold text-white hover:bg-[#432519] cursor-pointer"
              >
                Consultar
              </button>
            </div>
            {cepResult && (
              <p className="mt-2.5 text-[12px] leading-relaxed text-[#15803D] font-medium">
                {cepResult}
              </p>
            )}
          </div>

          {/* Nutrition table summary */}
          <div className="rounded-2xl border border-[#2B1810]/10 bg-white p-5">
            <div className="flex items-baseline justify-between border-b border-[#2B1810]/10 pb-3">
              <div>
                <h4 className="text-[15px] font-bold text-[#2B1810]">
                  Informação Nutricional (Referência)
                </h4>
                <p className="text-[12px] text-[#624D45]">{product.servingSize}</p>
              </div>
              <span className="font-display text-[20px] font-bold tabular-nums text-[#2B1810]">
                {product.calories} kcal
              </span>
            </div>

            <dl className="mt-3 divide-y divide-[#2B1810]/8 text-[13px] tabular-nums">
              {product.nutrition.map((row) => (
                <div key={row.label} className="flex items-center justify-between py-2.5">
                  <dt className="font-medium text-[#57423A]">{row.label}</dt>
                  <dd className="flex items-center gap-3 font-semibold text-[#2B1810]">
                    <span>{row.amount}</span>
                    {row.dailyValue && (
                      <span className="w-10 text-right text-[12px] font-normal text-[#624D45]">
                        {row.dailyValue} VD
                      </span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Ingredients & Highlights */}
          <div className="space-y-3">
            <h4 className="text-[13px] font-bold tracking-[0.04em] uppercase text-[#624D45]">
              Rotulagem &amp; Diferenciais
            </h4>
            <p className="text-[13px] leading-relaxed text-[#57423A]">
              {product.ingredientsSummary}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-[12px] font-semibold text-[#2B1810]">
              {product.highlights.map((item) => (
                <span key={item} className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

function SensoryMeter({
  label,
  value,
  accentHex,
}: {
  label: string;
  value: number;
  accentHex: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between text-[11px] font-semibold text-[#624D45]">
        <span>{label}</span>
        <span className="tabular-nums text-[#2B1810]">{value}/5</span>
      </div>
      <div className="mt-1.5 flex gap-1">
        {[1, 2, 3, 4, 5].map((step) => (
          <span
            key={step}
            className="h-1.5 flex-1 rounded-full"
            style={{
              backgroundColor: step <= value ? accentHex : "#EAE3DA",
            }}
          />
        ))}
      </div>
    </div>
  );
}
