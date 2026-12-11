import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ProductImage } from "@/components/store/ProductImage";
import { ensureStoreCartAssets } from "@/components/store/StoreChrome";
import {
  FLAVOR_PROFILES,
  NOVIDAS_ANALYSIS_STEPS,
  NOVIDAS_LYOPHILIZATION_PILLARS,
  NOVIDAS_Q1_OPTIONS,
  NOVIDAS_Q2_OPTIONS,
  NOVIDAS_Q3_OPTIONS,
  NOVIDAS_Q4_OPTIONS,
  computeNovidasResult,
  getFlavorKit,
  getFlavorProfile,
  type NovidasAnswers,
  type NovidasChocolate,
  type NovidasMoment,
  type NovidasPackIntent,
  type NovidasSensation,
} from "@/lib/novidas";
import { BRAND_TRANSPARENCY_PILLARS } from "@/lib/catalog";
import { COMPANY_INFO } from "@/lib/company";
import {
  DISPATCH_ORIGIN,
  MAX_INSTALLMENTS,
  SHIPPING_METHODS,
  addItem,
  formatBRL,
  isValidCep,
  loadCart,
  saveCart,
  setQty,
  summarize,
  type CartItem,
  type ShippingMethodId,
} from "@/lib/cart";

export const Route = createFileRoute("/novidas")({
  head: () => ({
    meta: [
      { title: "Descubra seu Crocá Ideal | Consultoria de Sabor — Crocá" },
      {
        name: "description",
        content:
          "Responda 4 perguntas rápidas e descubra qual dos 7 sabores de morango liofilizado com chocolate Crocá combina com você. R$ 35,89 o pacote e Correios Grátis para todo o Brasil.",
      },
      { property: "og:title", content: "Descubra seu Crocá Ideal | Consultoria de Sabor" },
      {
        property: "og:description",
        content:
          "Experiência sensorial Crocá: encontre sua combinação ideal entre os 7 sabores com Correios Grátis para todo o Brasil.",
      },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "/croca/video/estalo-poster.webp?v=2" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NovidasFunnelPage,
});

type StepIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

function playSoftStepTone(freq = 540) {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.03, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
    setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 250);
  } catch {
    /* ignore blocked autoplay audio context */
  }
}

function formatCepMask(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

function ConsultantHeader({ prompt }: { prompt: string }) {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center gap-3">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-full border border-[#EFDFD6] bg-white p-2 shadow-xs">
          <img src="/croca/symbol.svg" alt="" width="28" height="28" className="size-full object-contain" />
        </div>
        <div className="text-left">
          <p className="text-sm font-extrabold text-[#3A1D18]">Consultor Crocá</p>
          <p className="text-xs font-medium text-[#1E7A4C]">Online · Consultoria de sabor</p>
        </div>
      </div>

      <h1
        className="mt-4 text-left text-2xl font-extrabold leading-tight tracking-[-0.025em] text-[#3A1D18] sm:text-3xl"
        style={{ textWrap: "balance" }}
      >
        {prompt}
      </h1>
    </div>
  );
}

function NovidasFunnelPage() {
  const navigate = useNavigate();
  const heroVideoRef = useRef<HTMLVideoElement | null>(null);
  const processVideoRef = useRef<HTMLVideoElement | null>(null);

  const [step, setStep] = useState<StepIndex>(0);
  const [heroMuted, setHeroMuted] = useState(true);
  const [soundFx, setSoundFx] = useState(true);

  const [answers, setAnswers] = useState<NovidasAnswers>({
    chocolate: null,
    sensation: null,
    moment: null,
    packIntent: null,
  });

  // Etapa 5 (análise 1.8s)
  const [analysisDoneCount, setAnalysisDoneCount] = useState(0);

  // Etapa 6 (Mix 3 sabores editável + vídeos de liofilização)
  const [mixSlots, setMixSlots] = useState<[string, string, string]>([
    "croca-leite",
    "croca-rubi",
    "croca-limao",
  ]);
  const [editingSlotIdx, setEditingSlotIdx] = useState<number | null>(null);
  const [activePillarIdx, setActivePillarIdx] = useState(0);
  const [processMuted, setProcessMuted] = useState(true);

  // Fechamento Humanizado no Drawer lateral
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerItems, setDrawerItems] = useState<CartItem[]>([]);
  const [cep, setCep] = useState("");
  const [cepInfo, setCepInfo] = useState<{ status: "idle" | "loading" | "ok" | "error"; city?: string; uf?: string }>({
    status: "idle",
  });
  const [shippingMethod, setShippingMethod] = useState<ShippingMethodId>("correios-gratis");
  const [storeCartCount, setStoreCartCount] = useState(0);

  const result = useMemo(() => computeNovidasResult(answers), [answers]);

  // Sincroniza mix inicial e carrinho existente
  useEffect(() => {
    setMixSlots(result.mixIds);
  }, [result.mixIds]);

  useEffect(() => {
    ensureStoreCartAssets();
    const saved = loadCart();
    setStoreCartCount(summarize(saved.items).count);
    if (saved.cep && isValidCep(saved.cep)) {
      setCep(formatCepMask(saved.cep));
    }
    const onCartUpdate = () => {
      setStoreCartCount(summarize(loadCart().items).count);
    };
    window.addEventListener("croca:cart-updated", onCartUpdate);
    return () => window.removeEventListener("croca:cart-updated", onCartUpdate);
  }, []);

  // Etapa 5: animação de diagnóstico em 1.8s (3 etapas × 600ms)
  useEffect(() => {
    if (step !== 5) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced) {
      setAnalysisDoneCount(3);
      const doneTimer = setTimeout(() => setStep(6), 250);
      return () => clearTimeout(doneTimer);
    }

    setAnalysisDoneCount(0);
    const t1 = setTimeout(() => setAnalysisDoneCount(1), 500);
    const t2 = setTimeout(() => setAnalysisDoneCount(2), 1100);
    const t3 = setTimeout(() => setAnalysisDoneCount(3), 1600);
    const tEnd = setTimeout(() => {
      if (soundFx) playSoftStepTone(660);
      setStep(6);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 1850);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(tEnd);
    };
  }, [step, soundFx]);

  // ViaCEP lookup para a calculadora de prazo no drawer humanizado
  useEffect(() => {
    const clean = cep.replace(/\D/g, "");
    if (!isValidCep(clean)) {
      setCepInfo({ status: "idle" });
      return;
    }
    let cancelled = false;
    setCepInfo({ status: "loading" });
    void fetch(`https://viacep.com.br/ws/${clean}/json/`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (!data || data.erro) {
          setCepInfo({ status: "error" });
          return;
        }
        setCepInfo({ status: "ok", city: data.localidade || "", uf: data.uf || "" });
      })
      .catch(() => {
        if (!cancelled) setCepInfo({ status: "ok" });
      });
    return () => {
      cancelled = true;
    };
  }, [cep]);

  // Manter vídeo do processo rodando quando trocar de pilar
  useEffect(() => {
    const vid = processVideoRef.current;
    if (!vid) return;
    vid.muted = processMuted;
    const p = vid.play();
    if (p) p.catch(() => {});
  }, [activePillarIdx, processMuted, step]);

  // ESC fecha o drawer
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  const advanceStep = useCallback(
    (next: StepIndex, toneFreq = 520) => {
      if (soundFx) playSoftStepTone(toneFreq);
      setStep(next);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [soundFx],
  );

  const handleBack = () => {
    if (step === 0) {
      window.location.href = "/";
      return;
    }
    if (step === 6 || step === 5) {
      setStep(4);
      return;
    }
    setStep((prev) => Math.max(0, prev - 1) as StepIndex);
  };

  const pickQ1 = (value: NovidasChocolate) => {
    setAnswers((prev) => ({ ...prev, chocolate: value }));
    setTimeout(() => advanceStep(2, 520), 170);
  };

  const pickQ2 = (value: NovidasSensation) => {
    setAnswers((prev) => ({ ...prev, sensation: value }));
    setTimeout(() => advanceStep(3, 560), 170);
  };

  const pickQ3 = (value: NovidasMoment) => {
    setAnswers((prev) => ({ ...prev, moment: value }));
    setTimeout(() => advanceStep(4, 600), 170);
  };

  const pickQ4 = (value: NovidasPackIntent) => {
    setAnswers((prev) => ({ ...prev, packIntent: value }));
    setTimeout(() => advanceStep(5, 640), 170);
  };

  // Resumos financeiros reais (100% paridade com cart-core.js)
  const primaryKit = getFlavorKit(result.primary.kitId);
  const singlePix = useMemo(
    () => summarize([{ id: result.primary.kitId, qty: 1 }], { coupon: null }),
    [result.primary.kitId],
  );
  const singleCard = useMemo(
    () => summarize([{ id: result.primary.kitId, qty: 1 }], { coupon: null, method: "card" }),
    [result.primary.kitId],
  );

  const mixCartItems = useMemo(() => {
    let items: CartItem[] = [];
    for (const id of mixSlots) items = addItem(items, id, 1);
    return items;
  }, [mixSlots]);

  const mixSummary = useMemo(() => summarize(mixCartItems, { coupon: null }), [mixCartItems]);
  const mixCardSummary = useMemo(
    () => summarize(mixCartItems, { coupon: null, method: "card" }),
    [mixCartItems],
  );

  const drawerPixSummary = useMemo(
    () =>
      summarize(drawerItems, {
        coupon: null,
        cep: isValidCep(cep) ? cep : null,
        shippingMethod: isValidCep(cep) ? shippingMethod : null,
      }),
    [drawerItems, cep, shippingMethod],
  );
  const drawerCardSummary = useMemo(
    () =>
      summarize(drawerItems, {
        coupon: null,
        method: "card",
        cep: isValidCep(cep) ? cep : null,
        shippingMethod: isValidCep(cep) ? shippingMethod : null,
      }),
    [drawerItems, cep, shippingMethod],
  );

  const syncItemsToStore = (items: CartItem[]) => {
    const existing = loadCart();
    const cleanCep = cep.replace(/\D/g, "");
    const nextCart = {
      ...existing,
      items,
      coupon: null,
      cep: isValidCep(cleanCep) ? cleanCep : existing.cep,
      pix: null,
    };
    saveCart(nextCart);
    try {
      sessionStorage.setItem("ps-checkout-shipping-v1", shippingMethod);
    } catch {
      /* ignore */
    }
    const count = summarize(nextCart.items).count;
    setStoreCartCount(count);
    window.dispatchEvent(new CustomEvent("croca:cart-updated", { detail: { count } }));
    window.__crocaCart?.sync?.();
  };

  const openHumanizedDrawerWith = (items: CartItem[]) => {
    if (soundFx) playSoftStepTone(680);
    setDrawerItems(items);
    syncItemsToStore(items);
    setDrawerOpen(true);
  };

  const handleDrawerSetQty = (id: string, nextQty: number) => {
    setDrawerItems((prev) => {
      const updated = setQty(prev, id, nextQty);
      syncItemsToStore(updated);
      return updated;
    });
  };

  const handleDrawerAddFlavor = (id: string) => {
    setDrawerItems((prev) => {
      const updated = addItem(prev, id, 1);
      syncItemsToStore(updated);
      return updated;
    });
  };

  const handleGoCheckout = () => {
    if (drawerItems.length === 0) return;
    syncItemsToStore(drawerItems);
    setDrawerOpen(false);
    void navigate({ to: "/checkout" });
  };

  const toggleHeroSound = () => {
    const vid = heroVideoRef.current;
    if (!vid) return;
    const nextMuted = !heroMuted;
    vid.muted = nextMuted;
    if (!nextMuted) {
      vid.currentTime = 0;
      const p = vid.play();
      if (p) p.catch(() => {});
    }
    setHeroMuted(nextMuted);
  };

  // Percentual contínuo da barra de progresso no topo
  const progressPct =
    step === 0
      ? 8
      : step === 1
        ? 24
        : step === 2
          ? 44
          : step === 3
            ? 64
            : step === 4
              ? 82
              : step === 5
                ? 94
                : 100;

  const activePillar = NOVIDAS_LYOPHILIZATION_PILLARS[activePillarIdx] ?? NOVIDAS_LYOPHILIZATION_PILLARS[0]!;

  return (
    <div className="flex min-h-screen flex-col bg-[#FFF8F1] text-[#2A1512]">
      {/* Header minimalista sem distrações + barra de progresso contínua no topo */}
      <header className="sticky top-0 z-40 border-b border-[#EFDFD6] bg-[#FFF8F1]/95 backdrop-blur-md">
        <div className="h-1 w-full bg-[#F3E6DE]" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso da consultoria de sabor">
          <div
            className="h-full bg-[#C21A35] transition-all duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="mx-auto flex h-15 max-w-[1160px] items-center justify-between gap-4 px-4 sm:px-6">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex h-10 items-center gap-1.5 text-xs font-bold text-[#6E5650] transition-colors hover:text-[#3A1D18] sm:text-sm whitespace-nowrap shrink-0"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
            </svg>
            {step === 0 ? "Loja" : "Voltar"}
          </button>

          <a href="/" className="shrink-0" aria-label="Crocá — página inicial">
            <img src="/croca/logo.svg" alt="Crocá" width="112" height="32" className="h-7 w-auto sm:h-8" />
          </a>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSoundFx((s) => !s)}
              aria-label={soundFx ? "Desativar feedback sonoro" : "Ativar feedback sonoro"}
              aria-pressed={soundFx}
              className="hidden h-9 items-center gap-1.5 rounded-full border border-[#EFDFD6] bg-white px-3 text-[11px] font-semibold text-[#6E5650] transition-colors hover:border-[#C21A35] hover:text-[#3A1D18] sm:inline-flex"
            >
              <span>{soundFx ? "Som ativo" : "Sem som"}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const current = loadCart().items;
                setDrawerItems(current.length ? current : drawerItems);
                setDrawerOpen(true);
              }}
              aria-label={`Abrir sacola (${storeCartCount} itens)`}
              className="relative inline-flex size-10 items-center justify-center rounded-full text-[#3A1D18] transition-colors hover:bg-[#FDEEF0]"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 4h2l2.2 10.5a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.2L20 8H7" />
                <circle cx="9.5" cy="19.5" r="1.3" />
                <circle cx="17" cy="19.5" r="1.3" />
              </svg>
              <span className="absolute right-0.5 top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#C21A35] px-1 text-[10px] font-bold tabular-nums text-white">
                {storeCartCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* ============================================================
            ETAPA 0 — ABERTURA SENSORIAL (FULL-BLEED HERO COM VÍDEO REAL)
           ============================================================ */}
        {step === 0 && (
          <section
            className="relative flex min-h-[calc(100svh-64px)] items-center overflow-hidden bg-[#1D0B08]"
            aria-labelledby="novidas-hero-title"
          >
            {/* Vídeo em loop 4K / High-Res da quebra e crocância do morango */}
            <video
              ref={heroVideoRef}
              src="/croca/video/estalo.mp4?v=2"
              poster="/croca/video/estalo-poster.webp?v=2"
              autoPlay
              muted={heroMuted}
              playsInline
              loop
              preload="auto"
              aria-label="Vídeo macro do morango Crocá sendo partido ao meio, mostrando a casca de chocolate e o interior liofilizado crocante"
              className="absolute inset-0 size-full object-cover"
            />
            {/* Contrast scrim medido para leitura >= 4.5:1 */}
            <div
              className="absolute inset-0 bg-gradient-to-r from-[#190906]/92 via-[#190906]/72 to-[#190906]/45"
              aria-hidden="true"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#190906]/85 via-transparent to-[#190906]/35"
              aria-hidden="true"
            />

            <div className="relative z-10 mx-auto grid w-full max-w-[1160px] items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:py-20">
              <div className="max-w-2xl text-[#FFF8F1]">
                <p className="text-xs font-bold tracking-[0.12em] text-[#F4A6B1] sm:text-[13px]">
                  Consultoria de sabor Crocá · 30 segundos
                </p>

                <h1
                  id="novidas-hero-title"
                  className="mt-4 text-[clamp(2.25rem,5vw,4rem)] font-extrabold leading-[1.04] tracking-[-0.03em] text-white"
                  style={{ textWrap: "balance" }}
                >
                  Você ainda não experimentou um{" "}
                  <em className="font-['Lora',Georgia,serif] font-semibold italic text-[#FDEEF0]">
                    morango assim
                  </em>
                  .
                </h1>

                <p className="mt-5 max-w-xl text-base leading-relaxed text-[#FFF8F1]/90 sm:text-lg">
                  A crocância real do morango liofilizado inteiro envolto em chocolate de verdade. Responda 4 perguntas rápidas e descubra qual dos nossos 7 sabores foi feito para o seu paladar.
                </p>

                <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={() => advanceStep(1, 500)}
                    className="inline-flex h-14 items-center justify-center gap-2.5 rounded-full bg-[#C21A35] px-8 text-[15px] font-extrabold tracking-[0.02em] text-white shadow-[0_14px_34px_rgb(194_26_53_/_0.42)] transition-all duration-150 hover:scale-[1.01] hover:bg-[#D82240] active:scale-[0.99] whitespace-nowrap shrink-0"
                  >
                    Descobrir meu Crocá ideal
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5 12h14M13 5l7 7-7 7" />
                    </svg>
                  </button>

                  <a
                    href="/#comprar"
                    className="inline-flex h-14 items-center justify-center rounded-full border border-white/30 bg-white/10 px-6 text-sm font-bold text-[#FFF8F1] backdrop-blur-xs transition-colors hover:bg-white/20 whitespace-nowrap shrink-0"
                  >
                    Já sei meu sabor · comprar direto
                  </a>
                </div>

                {/* Informações objetivas da loja logo abaixo do CTA */}
                <div className="mt-7 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-[#FFF8F1]/85 sm:text-sm">
                  <strong className="font-extrabold text-white">7 sabores oficiais (250 g)</strong>
                  <span aria-hidden="true">·</span>
                  <span>Pix ou cartão em até 5x</span>
                  <span aria-hidden="true">·</span>
                  <span>Correios Grátis para todo o Brasil</span>
                </div>
              </div>

              {/* Cartão lateral discreto com controle de áudio do estalo e prévia dos 7 sabores */}
              <div className="flex flex-col items-start gap-4 lg:items-end">
                <button
                  type="button"
                  onClick={toggleHeroSound}
                  aria-pressed={!heroMuted}
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-white/25 bg-[#190906]/70 px-5 text-xs font-bold text-[#FFF8F1] backdrop-blur-md transition-colors hover:bg-[#190906]/90"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {heroMuted ? (
                      <>
                        <path d="M11 5L6 9H2v6h4l5 4V5z" />
                        <path d="M23 9l-6 6M17 9l6 6" />
                      </>
                    ) : (
                      <>
                        <path d="M11 5L6 9H2v6h4l5 4V5z" />
                        <path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14" />
                      </>
                    )}
                  </svg>
                  {heroMuted ? "Ouvir o estalo real" : "Som do estalo ligado"}
                </button>

                <div className="w-full max-w-sm rounded-3xl border border-white/15 bg-[#190906]/70 p-4 text-[#FFF8F1] backdrop-blur-md">
                  <div className="flex items-center gap-3.5">
                    <div className="size-16 shrink-0 overflow-hidden rounded-2xl bg-white p-1.5">
                      <ProductImage
                        src="/croca/embalagens/linha-completa.webp?v=3"
                        alt="Os 7 sabores Crocá"
                        fallbackTitle="7 sabores Crocá"
                        width={160}
                        height={160}
                        className="size-full object-contain"
                      />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#F4A6B1]">7 sabores · 250 g</p>
                      <p className="mt-0.5 text-sm font-extrabold leading-snug text-white">
                        Do Ao Leite ao Rubi, Limão Siciliano e Zero Açúcar.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ============================================================
            ETAPA 1 — PERGUNTA 1: BASE DE CHOCOLATE FAVORITA
           ============================================================ */}
        {step === 1 && (
          <section className="mx-auto max-w-[920px] px-4 py-10 sm:px-6 md:py-16">
            <p className="mx-auto mb-3 max-w-2xl text-xs font-bold tracking-[0.08em] text-[#C21A35] tabular-nums">
              Pergunta 1 de 4 · Base de chocolate
            </p>
            <ConsultantHeader prompt="Vamos encontrar sua combinação perfeita! Primeiro: qual chocolate faz seus olhos brilharem?" />

            <div className="mx-auto mt-8 grid max-w-2xl gap-4 sm:grid-cols-2" role="radiogroup" aria-label="Base de chocolate favorita">
              {NOVIDAS_Q1_OPTIONS.map((opt) => {
                const active = answers.chocolate === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => pickQ1(opt.value)}
                    className={`group flex flex-col overflow-hidden rounded-2xl border bg-white text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99] ${
                      active
                        ? "border-[#C21A35] ring-2 ring-[#C21A35]/20"
                        : "border-[#EFDFD6] hover:border-[#C21A35]/60"
                    }`}
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#FFF8F1] p-4">
                      <ProductImage
                        src={opt.image}
                        alt={opt.title}
                        fallbackTitle={opt.title}
                        width={420}
                        height={280}
                        className="size-full object-contain transition-transform duration-200 group-hover:scale-[1.04]"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-4 sm:p-5">
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-block size-3 shrink-0 rounded-full border border-black/15"
                          style={{ backgroundColor: opt.swatch }}
                          aria-hidden="true"
                        />
                        <span className="text-base font-extrabold text-[#3A1D18]">{opt.title}</span>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#6E5650]">{opt.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* ============================================================
            ETAPA 2 — PERGUNTA 2: O QUE VOCÊ MAIS BUSCA NA EXPERIÊNCIA
           ============================================================ */}
        {step === 2 && (
          <section className="mx-auto max-w-[920px] px-4 py-10 sm:px-6 md:py-16">
            <p className="mx-auto mb-3 max-w-2xl text-xs font-bold tracking-[0.08em] text-[#C21A35] tabular-nums">
              Pergunta 2 de 4 · Sensação favorita
            </p>
            <ConsultantHeader prompt="Quando você morde um Crocá, o que mais te dá vontade?" />

            <div className="mx-auto mt-8 grid max-w-2xl gap-4" role="radiogroup" aria-label="Sensação favorita na mordida">
              {NOVIDAS_Q2_OPTIONS.map((opt) => {
                const active = answers.sensation === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => pickQ2(opt.value)}
                    className={`group flex flex-col overflow-hidden rounded-2xl border bg-white text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99] sm:flex-row sm:items-center ${
                      active
                        ? "border-[#C21A35] ring-2 ring-[#C21A35]/20"
                        : "border-[#EFDFD6] hover:border-[#C21A35]/60"
                    }`}
                  >
                    <div className="aspect-[16/9] w-full shrink-0 overflow-hidden bg-[#FFF8F1] sm:aspect-square sm:w-36">
                      <ProductImage
                        src={opt.image}
                        alt={opt.title}
                        fallbackTitle={opt.title}
                        width={320}
                        height={320}
                        className="size-full object-cover transition-transform duration-200 group-hover:scale-[1.04]"
                      />
                    </div>
                    <div className="flex-1 p-5">
                      <span className="block text-base font-extrabold text-[#3A1D18] sm:text-lg">{opt.title}</span>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#6E5650]">{opt.subtitle}</p>
                    </div>
                    <span className="hidden pr-5 text-[#C21A35] sm:inline-block" aria-hidden="true">
                      →
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* ============================================================
            ETAPA 3 — PERGUNTA 3: PARA QUAL MOMENTO É O SEU CROCÁ
           ============================================================ */}
        {step === 3 && (
          <section className="mx-auto max-w-[920px] px-4 py-10 sm:px-6 md:py-16">
            <p className="mx-auto mb-3 max-w-2xl text-xs font-bold tracking-[0.08em] text-[#C21A35] tabular-nums">
              Pergunta 3 de 4 · Momento de consumo
            </p>
            <ConsultantHeader prompt="Qual vai ser o cenário do seu próximo momento Crocá?" />

            <div className="mx-auto mt-8 grid max-w-2xl gap-3.5 sm:grid-cols-2" role="radiogroup" aria-label="Cenário do próximo momento Crocá">
              {NOVIDAS_Q3_OPTIONS.map((opt, idx) => {
                const active = answers.moment === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => pickQ3(opt.value)}
                    className={`flex flex-col justify-between rounded-2xl border bg-white p-5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99] ${
                      active
                        ? "border-[#C21A35] bg-[#FDEEF0]/40 ring-2 ring-[#C21A35]/20"
                        : "border-[#EFDFD6] hover:border-[#C21A35]/60"
                    }`}
                  >
                    <div>
                      <span className="text-xs font-extrabold tabular-nums text-[#C21A35]">0{idx + 1}</span>
                      <span className="mt-2 block text-base font-extrabold text-[#3A1D18]">{opt.title}</span>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#6E5650]">{opt.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* ============================================================
            ETAPA 4 — PERGUNTA 4: INTENSIDADE DA VONTADE (ANCORAGEM DE TICKET)
           ============================================================ */}
        {step === 4 && (
          <section className="mx-auto max-w-[920px] px-4 py-10 sm:px-6 md:py-16">
            <p className="mx-auto mb-3 max-w-2xl text-xs font-bold tracking-[0.08em] text-[#C21A35] tabular-nums">
              Pergunta 4 de 4 · Como você prefere pedir
            </p>
            <ConsultantHeader prompt="Para fechar seu diagnóstico: como você prefere pedir hoje?" />

            <div className="mx-auto mt-8 grid max-w-2xl gap-4" role="radiogroup" aria-label="Preferência de pedido">
              {NOVIDAS_Q4_OPTIONS.map((opt) => {
                const active = answers.packIntent === opt.value;
                const isMix = opt.value === "mix-3";
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => pickQ4(opt.value)}
                    className={`group flex flex-col gap-4 rounded-3xl border p-5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99] sm:flex-row sm:items-center sm:p-6 ${
                      isMix
                        ? "border-2 border-[#C21A35] bg-white shadow-[0_10px_28px_rgb(194_26_53_/_0.09)]"
                        : "border-[#EFDFD6] bg-white hover:border-[#C21A35]/60"
                    }`}
                  >
                    <div className="size-20 shrink-0 overflow-hidden rounded-2xl border border-[#EFDFD6] bg-[#FFF8F1] p-2">
                      <ProductImage
                        src={isMix ? "/croca/embalagens/mix-3-sabores.webp?v=3" : "/croca/embalagens/leite.webp?v=3"}
                        alt={opt.title}
                        fallbackTitle={opt.title}
                        width={180}
                        height={180}
                        className="size-full object-contain"
                      />
                    </div>
                    <div className="flex-1">
                      {opt.highlight && (
                        <p className="text-xs font-extrabold tracking-[0.06em] text-[#1E7A4C]">
                          {opt.highlight} · 750 g · Correios Grátis
                        </p>
                      )}
                      <span className="mt-1 block text-base font-extrabold text-[#3A1D18] sm:text-lg">
                        {opt.title}
                      </span>
                      <p className="mt-1 text-sm leading-relaxed text-[#6E5650]">{opt.subtitle}</p>
                    </div>
                    <span className="hidden text-lg font-bold text-[#C21A35] sm:inline-block" aria-hidden="true">
                      →
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* ============================================================
            ETAPA 5 — TELA DE DIAGNÓSTICO EM TEMPO REAL (1.8s)
           ============================================================ */}
        {step === 5 && (
          <section className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-4 py-14 text-center sm:px-6">
            <div className="flex size-16 items-center justify-center rounded-full border border-[#EFDFD6] bg-white p-3.5 shadow-sm">
              <img src="/croca/symbol.svg" alt="" width="36" height="36" className="size-full object-contain" />
            </div>

            <p className="mt-5 text-xs font-bold tracking-[0.08em] text-[#C21A35]">Diagnóstico sensorial</p>
            <h1 className="mt-2 text-2xl font-extrabold text-[#3A1D18] sm:text-3xl">
              Montando sua combinação Crocá…
            </h1>

            <ul className="mt-8 w-full space-y-3 text-left" aria-live="polite">
              {NOVIDAS_ANALYSIS_STEPS.map((label, idx) => {
                const done = analysisDoneCount > idx;
                return (
                  <li
                    key={label}
                    className={`flex items-center gap-3.5 rounded-2xl border px-4 py-3.5 text-sm transition-all duration-300 ${
                      done
                        ? "border-[#1E7A4C]/30 bg-white font-semibold text-[#3A1D18] shadow-xs"
                        : "border-[#EFDFD6] bg-[#FFF8F1] text-[#7D6660]"
                    }`}
                  >
                    <span
                      className={`inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold transition-colors ${
                        done ? "bg-[#1E7A4C] text-white" : "border border-[#DFC9BE] bg-white text-[#7D6660]"
                      }`}
                      aria-hidden="true"
                    >
                      {done ? "✓" : idx + 1}
                    </span>
                    <span>{label}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* ============================================================
            ETAPA 6 — RESULTADO PERSONALIZADO + UPGRADE MIX 3 + QUEBRA DE OBJEÇÃO
           ============================================================ */}
        {step === 6 && (
          <div>
            {/* 1. Card Principal — Sua Combinação Nº 1 */}
            <section className="mx-auto max-w-[1160px] px-4 pb-10 pt-8 sm:px-6 md:pb-14 md:pt-12" aria-labelledby="novidas-result-title">
              <div className="mx-auto max-w-2xl text-center">
                <p className="text-xs font-extrabold tracking-[0.08em] text-[#1E7A4C]">
                  {result.compatibilityPct}% de compatibilidade com seu paladar
                </p>
                <h1
                  id="novidas-result-title"
                  className="mt-2 text-2xl font-extrabold leading-tight tracking-[-0.025em] text-[#3A1D18] sm:text-4xl"
                  style={{ textWrap: "balance" }}
                >
                  Sua combinação nº 1 é o{" "}
                  <em className="font-['Lora',Georgia,serif] font-semibold italic text-[#C21A35]">
                    {result.primary.name}
                  </em>
                </h1>
              </div>

              <div className="mt-8 grid items-stretch gap-6 rounded-3xl border border-[#EFDFD6] bg-white p-5 shadow-[0_12px_32px_rgb(58_29_24_/_0.06)] sm:p-8 lg:grid-cols-[0.95fr_1.15fr] lg:gap-10">
                <div className="flex flex-col justify-between rounded-2xl border border-[#F3E6DE] bg-[#FFF8F1] p-6">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#7D6660]">
                    <span className="font-bold text-[#C21A35]">Sabor recomendado</span>
                    <span>Pacote selado 250 g</span>
                  </div>
                  <div className="mx-auto my-4 aspect-square w-full max-w-[320px]">
                    <ProductImage
                      src={result.primary.image}
                      alt={result.primary.name}
                      fallbackTitle={result.primary.name}
                      width={700}
                      height={700}
                      loading="eager"
                      className="size-full object-contain"
                    />
                  </div>
                  <p className="text-center text-xs italic text-[#6E5650]">{result.primary.tastingNote}</p>
                </div>

                <div className="flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#7D6660]">
                      <span className="font-bold text-[#1E7A4C]">
                        {result.compatibilityPct}% compatível
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Morango inteiro liofilizado</span>
                      <span aria-hidden="true">·</span>
                      <span>Validade impressa no rótulo</span>
                    </div>

                    <h2 className="mt-2.5 text-2xl font-extrabold text-[#3A1D18] sm:text-3xl">
                      {result.primary.name}
                    </h2>
                    <p className="mt-1 text-sm font-semibold text-[#C21A35]">{result.primary.tagline}</p>

                    <p className="mt-4 text-[15px] leading-relaxed text-[#3A1D18] sm:text-base">
                      {result.personalizedExplanation}
                    </p>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#6E5650]">
                      {result.momentNote}
                    </p>

                    <div className="mt-6 rounded-2xl border border-[#EFDFD6] bg-[#FFF8F1] p-4 sm:p-5">
                      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 tabular-nums">
                        <span className="text-3xl font-extrabold text-[#C21A35]">
                          {formatBRL(singlePix.total)}
                        </span>
                        <span className="text-xs font-bold text-[#3A1D18]">no Pix ou no cartão</span>
                      </div>
                      <p className="mt-1.5 text-xs text-[#523E39] tabular-nums sm:text-[13px]">
                        Mesmo preço no Pix e no cartão · ou{" "}
                        {MAX_INSTALLMENTS}x de {formatBRL(singleCard.installment)} no cartão
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#F3E6DE] pt-4 text-xs text-[#6E5650]">
                    <span>Quer montar um mix com 3 sabores abaixo?</span>
                    <button
                      type="button"
                      onClick={() => advanceStep(1, 480)}
                      className="font-bold text-[#C21A35] underline-offset-4 hover:underline"
                    >
                      Refazer diagnóstico
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* 2. Bloco de Mix Recomendado (3 sabores · 750 g) */}
            <section className="border-t border-[#EFDFD6] bg-[#FDEEF0] py-12 md:py-16" aria-labelledby="novidas-mix-title">
              <div className="mx-auto max-w-[1040px] px-4 sm:px-6">
                <div className="rounded-3xl border-2 border-[#1E7A4C] bg-white p-5 shadow-[0_14px_36px_rgb(30_122_76_/_0.12)] sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-extrabold tracking-[0.06em] text-[#1E7A4C]">
                      Mix personalizado · 3 sabores
                    </span>
                    <span className="font-bold tabular-nums text-[#6E5650]">3 pacotes · 750 g</span>
                  </div>

                  <h2
                    id="novidas-mix-title"
                    className="mt-2 text-2xl font-extrabold leading-tight tracking-[-0.02em] text-[#3A1D18] sm:text-3xl"
                  >
                    Seu Mix Recomendado{" "}
                    <em className="font-['Lora',Georgia,serif] font-semibold italic text-[#1E7A4C]">
                      com 3 sabores
                    </em>
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#523E39]">
                    Unimos o seu sabor principal a 2 sabores complementares para o seu paladar. Clique em qualquer pacote para trocar entre os 7 sabores da loja.
                  </p>

                  {/* Regra unificada de envio */}
                  <div className="mt-5 rounded-2xl border border-[#1E7A4C]/25 bg-[#1E7A4C]/[0.06] p-4">
                    <p className="text-xs font-extrabold text-[#1E7A4C] sm:text-sm">
                      Correios Grátis para todo o Brasil em qualquer pedido · Opções SEDEX e Expresso disponíveis no checkout
                    </p>
                  </div>

                  {/* 3 Slots Visuais Editáveis */}
                  <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                    {mixSlots.map((kitId, idx) => {
                      const prof = getFlavorProfile(kitId);
                      const isEditing = editingSlotIdx === idx;
                      return (
                        <button
                          key={`${idx}-${kitId}`}
                          type="button"
                          onClick={() => setEditingSlotIdx(isEditing ? null : idx)}
                          aria-expanded={isEditing}
                          className={`flex items-center gap-3.5 rounded-2xl border p-3.5 text-left transition-all sm:flex-col sm:text-center ${
                            isEditing
                              ? "border-[#C21A35] bg-[#FDEEF0]/50 ring-2 ring-[#C21A35]/20"
                              : "border-[#EFDFD6] bg-[#FFF8F1] hover:border-[#C21A35]/60"
                          }`}
                        >
                          <div className="size-20 shrink-0 overflow-hidden rounded-xl bg-white p-2 sm:size-28">
                            <ProductImage
                              src={prof.image}
                              alt={prof.name}
                              fallbackTitle={prof.shortName}
                              width={240}
                              height={240}
                              className="size-full object-contain"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <span className="block text-[11px] font-bold text-[#7D6660]">
                              {idx === 0 ? "1 · Sabor Principal" : `${idx + 1} · Complementar`}
                            </span>
                            <span className="mt-0.5 block text-sm font-extrabold text-[#3A1D18]">
                              {prof.name}
                            </span>
                            <span className="mt-1 inline-block text-xs font-bold text-[#C21A35]">
                              {isEditing ? "Fechar seletor" : "Trocar sabor"}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Seletor visual com as fotos dos 7 sabores */}
                  {editingSlotIdx !== null && (
                    <div className="mt-4 rounded-2xl border border-[#EFDFD6] bg-[#FFF8F1] p-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-extrabold text-[#3A1D18] sm:text-sm">
                          Escolha qual dos 7 sabores colocar no pacote {editingSlotIdx + 1}:
                        </p>
                        <button
                          type="button"
                          onClick={() => setEditingSlotIdx(null)}
                          className="text-xs font-bold text-[#6E5650] hover:text-[#3A1D18]"
                        >
                          Fechar
                        </button>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                        {FLAVOR_PROFILES.map((flavor) => {
                          const selected = mixSlots[editingSlotIdx] === flavor.kitId;
                          return (
                            <button
                              key={flavor.kitId}
                              type="button"
                              onClick={() => {
                                setMixSlots((prev) => {
                                  const next: [string, string, string] = [...prev] as [string, string, string];
                                  next[editingSlotIdx] = flavor.kitId;
                                  return next;
                                });
                                setEditingSlotIdx(null);
                                if (soundFx) playSoftStepTone(580);
                              }}
                              className={`flex flex-col items-center rounded-xl border bg-white p-2 text-center transition-all ${
                                selected
                                  ? "border-[#C21A35] ring-2 ring-[#C21A35]/20"
                                  : "border-[#EFDFD6] hover:border-[#C21A35]/50"
                              }`}
                            >
                              <div className="size-14">
                                <ProductImage
                                  src={flavor.image}
                                  alt={flavor.shortName}
                                  fallbackTitle={flavor.shortName}
                                  width={120}
                                  height={120}
                                  className="size-full object-contain"
                                />
                              </div>
                              <span className="mt-1.5 text-[11px] font-bold leading-tight text-[#3A1D18]">
                                {flavor.shortName}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* CTAs com precificação transparente */}
                  <div className="mt-7 border-t border-[#F3E6DE] pt-6 text-center">
                    <div className="flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1 tabular-nums">
                      <span className="text-3xl font-extrabold text-[#1E7A4C] sm:text-4xl">
                        {formatBRL(mixSummary.total)}
                      </span>
                      <span className="text-sm font-bold text-[#3A1D18]">
                        no Pix ou no cartão
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#6E5650] tabular-nums sm:text-sm">
                      Mesmo preço no Pix e no cartão · ou{" "}
                      {MAX_INSTALLMENTS}x de {formatBRL(mixCardSummary.installment)} no cartão
                    </p>

                    <button
                      type="button"
                      onClick={() => openHumanizedDrawerWith(mixCartItems)}
                      className="mt-5 inline-flex h-14 w-full max-w-xl items-center justify-center rounded-full bg-[#1E7A4C] px-7 text-sm font-extrabold tracking-[0.02em] text-white shadow-[0_12px_28px_rgb(30_122_76_/_0.28)] transition-all hover:bg-[#16623C] active:scale-[0.99] sm:text-base"
                    >
                      Garantir meu mix de 3 sabores — {formatBRL(mixSummary.total)} no Pix
                    </button>

                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={() => openHumanizedDrawerWith([{ id: result.primary.kitId, qty: 1 }])}
                        className="text-sm font-bold text-[#6E5650] underline decoration-[#D8C1B6] underline-offset-4 transition-colors hover:text-[#C21A35] hover:decoration-[#C21A35]"
                      >
                        Levar apenas 1 pacote de {result.primary.name} ({formatBRL(singlePix.total)} no Pix · normal {formatBRL(primaryKit.price)})
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 3. Bloco de Quebra de Objeção (Processo de Liofilização em vídeo + 3 avaliações reais) */}
            <section className="bg-[#3A1D18] py-14 text-[#FFF8F1] md:py-18" aria-labelledby="novidas-process-title">
              <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
                <div className="grid items-center gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
                  <div className="overflow-hidden rounded-3xl border border-white/15 bg-[#24100D] shadow-[0_18px_40px_rgb(0_0_0_/_0.3)]">
                    <div className="aspect-video w-full overflow-hidden lg:aspect-[4/3]">
                      <video
                        ref={processVideoRef}
                        key={activePillar.videoSrc}
                        src={activePillar.videoSrc}
                        poster={activePillar.poster}
                        autoPlay
                        muted={processMuted}
                        playsInline
                        loop
                        preload="metadata"
                        aria-label={`Processo Crocá: ${activePillar.title}`}
                        className="size-full object-cover"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-3 border-t border-white/10 px-5 py-3.5 text-xs">
                      <span className="font-bold text-[#FDEEF0]">
                        {activePillar.step} · {activePillar.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => setProcessMuted((m) => !m)}
                        className="rounded-full border border-white/20 px-3 py-1 font-bold text-[#FFF8F1] hover:bg-white/10"
                      >
                        {processMuted ? "Ouvir vídeo" : "Som ligado"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-bold tracking-[0.08em] text-[#F4A6B1]">Processo de liofilização</p>
                    <h2
                      id="novidas-process-title"
                      className="mt-2 text-2xl font-extrabold leading-tight tracking-[-0.02em] text-white sm:text-4xl"
                      style={{ textWrap: "balance" }}
                    >
                      Morango inteiro de verdade,{" "}
                      <em className="font-['Lora',Georgia,serif] font-semibold italic text-[#FDEEF0]">
                        crocante sem cozinhar
                      </em>
                      .
                    </h2>

                    <div className="mt-6 space-y-2.5">
                      {NOVIDAS_LYOPHILIZATION_PILLARS.map((pillar, idx) => {
                        const active = idx === activePillarIdx;
                        return (
                          <button
                            key={pillar.step}
                            type="button"
                            onClick={() => setActivePillarIdx(idx)}
                            aria-pressed={active}
                            className={`flex w-full items-start gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                              active
                                ? "border-[#F4A6B1]/60 bg-white/12 text-white"
                                : "border-white/10 bg-white/[0.03] text-[#FFF8F1]/80 hover:border-white/25"
                            }`}
                          >
                            <span
                              className={`mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold tabular-nums ${
                                active ? "bg-[#C21A35] text-white" : "bg-white/12 text-[#FDEEF0]"
                              }`}
                            >
                              {pillar.step}
                            </span>
                            <span>
                              <strong className="block text-sm font-extrabold text-white">{pillar.title}</strong>
                              <span className="mt-1 block text-xs leading-relaxed text-[#FFF8F1]/75">
                                {pillar.description}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Transparência Crocá + Informações de Compra Segura */}
            <section className="bg-white py-14 md:py-16" aria-labelledby="novidas-transparency-title">
              <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
                <div className="mx-auto max-w-2xl text-center">
                  <p className="text-xs font-bold tracking-[0.08em] text-[#C21A35]">Transparência Crocá</p>
                  <h2 id="novidas-transparency-title" className="mt-2 text-2xl font-extrabold text-[#3A1D18] sm:text-3xl">
                    O que você recebe em cada pacote.
                  </h2>
                  <p className="mt-2 text-xs text-[#6E5650] sm:text-sm">
                    Processo de liofilização real, rotulagem completa no pacote e direitos garantidos pelo Código de Defesa do Consumidor.
                  </p>
                </div>

                <div className="mt-8 grid gap-5 md:grid-cols-3">
                  {BRAND_TRANSPARENCY_PILLARS.map((pillar) => (
                    <div
                      key={pillar.num}
                      className="flex flex-col rounded-2xl border border-[#EFDFD6] bg-[#FFF8F1] p-6"
                    >
                      <span className="text-xs font-extrabold uppercase tracking-wider text-[#C21A35]">
                        {pillar.num} · {pillar.tag}
                      </span>
                      <h3 className="mt-2 text-base font-extrabold text-[#3A1D18]">{pillar.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#6E5650]">{pillar.description}</p>
                    </div>
                  ))}
                </div>

                {/* Selos de compra segura */}
                <div className="mt-10 grid gap-3 border-t border-[#EFDFD6] pt-8 text-center text-xs text-[#523E39] sm:grid-cols-3 sm:text-sm">
                  <p>
                    <strong className="block font-extrabold text-[#3A1D18]">Despacho em até 24 h úteis</strong>
                    Saindo de {DISPATCH_ORIGIN} com código de rastreio
                  </p>
                  <p>
                    <strong className="block font-extrabold text-[#3A1D18]">Pagamento seguro</strong>
                    Pix ou cartão em até 5x, pelo mesmo preço
                  </p>
                  <p>
                    <strong className="block font-extrabold text-[#3A1D18]">Arrependimento garantido (CDC)</strong>
                    7 dias corridos após o recebimento —{" "}
                    <a href="/garantia" className="font-semibold text-[#C21A35] underline underline-offset-2">
                      ver política
                    </a>
                  </p>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      <footer className="bg-[#3A1D18] text-[#FFF8F1]/85">
        <div className="mx-auto max-w-[1160px] px-4 py-10 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-white">Fale conosco</p>
              <ul className="mt-3 space-y-1.5 text-xs text-[#FFF8F1]/80">
                <li>
                  Vendas:{" "}
                  <a href={COMPANY_INFO.salesPhoneHref} className="font-semibold text-white hover:underline">
                    {COMPANY_INFO.salesPhone}
                  </a>{" "}
                  · Telefone:{" "}
                  <a href={COMPANY_INFO.landlinePhoneHref} className="font-semibold text-white hover:underline">
                    {COMPANY_INFO.landlinePhone}
                  </a>
                </li>
                <li>
                  E-mail:{" "}
                  <a href={`mailto:${COMPANY_INFO.supportEmail}`} className="underline hover:text-white">
                    {COMPANY_INFO.supportEmail}
                  </a>{" "}
                  ·{" "}
                  <a href={`mailto:${COMPANY_INFO.adminEmail}`} className="underline hover:text-white">
                    {COMPANY_INFO.adminEmail}
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-white">Endereço</p>
              <p className="mt-3 text-xs leading-relaxed text-[#FFF8F1]/80">
                <strong className="text-white">{COMPANY_INFO.distributionLabel}</strong> · {COMPANY_INFO.districtLabel}
                <br />
                {COMPANY_INFO.streetAddress} · {COMPANY_INFO.physicalStoreNote}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-white">Pague com &amp; Compra segura</p>
              <p className="mt-3 text-xs leading-relaxed text-[#FFF8F1]/80">
                Pix (com desconto no pedido) · Cartão ({COMPANY_INFO.paymentBrands.join(", ")})
                <br />
                Site protegido com certificado SSL
              </p>
            </div>
          </div>
          <div className="mt-7 flex flex-col gap-2 border-t border-white/15 pt-5 text-xs text-[#FFF8F1]/65 sm:flex-row sm:items-center sm:justify-between">
            <span>
              © 2026 {COMPANY_INFO.brandName} | {COMPANY_INFO.legalName} - {COMPANY_INFO.cnpjFormatted} | Todos os direitos reservados
            </span>
            <nav className="flex flex-wrap gap-4">
              <a href="/garantia" className="underline hover:text-white">Trocas e devoluções</a>
              <a href="/termos-e-condicoes" className="underline hover:text-white">Termos</a>
              <a href="/politica-de-privacidade" className="underline hover:text-white">Privacidade</a>
            </nav>
          </div>
        </div>
      </footer>

      {/* ============================================================
          4. FECHAMENTO HUMANIZADO NO DRAWER LATERAL (Slide-over Sheet)
         ============================================================ */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#1D0B08]/55 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="novidas-drawer-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <div className="flex h-full w-full max-w-md flex-col bg-[#FFF8F1] shadow-2xl">
            {/* Topo acolhedor */}
            <div className="flex items-start justify-between gap-4 border-b border-[#EFDFD6] bg-white px-5 py-4">
              <div>
                <p className="text-xs font-bold text-[#C21A35]">Resumo do seu pedido</p>
                <h2 id="novidas-drawer-title" className="mt-0.5 text-lg font-extrabold text-[#3A1D18]">
                  Seu momento Crocá está quase pronto!
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Fechar sacola"
                className="inline-flex size-9 items-center justify-center rounded-full text-[#3A1D18] hover:bg-[#FDEEF0]"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>

            {/* Regra unificada de envio dentro do Drawer */}
            <div className="border-b border-[#EFDFD6] bg-[#FDEEF0]/60 px-5 py-3">
              <p className="text-xs font-extrabold text-[#1E7A4C]">
                Correios Grátis (Envio Econômico) para todo o Brasil em qualquer pedido.
              </p>
              <p className="mt-0.5 text-[11px] text-[#6E5650]">
                SEDEX e Expresso também disponíveis como opções pagas no checkout.
              </p>
            </div>

            {/* Conteúdo rolável */}
            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
              {drawerPixSummary.lines.length === 0 ? (
                <div className="rounded-2xl border border-[#EFDFD6] bg-white p-6 text-center">
                  <p className="text-sm font-semibold text-[#523E39]">Sua sacola está vazia.</p>
                  <button
                    type="button"
                    onClick={() => handleDrawerAddFlavor(result.primary.kitId)}
                    className="mt-3 inline-flex h-10 items-center justify-center rounded-full bg-[#C21A35] px-5 text-xs font-bold text-white"
                  >
                    Adicionar {result.primary.name}
                  </button>
                </div>
              ) : (
                <ul className="space-y-3">
                  {drawerPixSummary.lines.map((line) => (
                    <li
                      key={line.id}
                      className="flex items-center gap-3.5 rounded-2xl border border-[#EFDFD6] bg-white p-3"
                    >
                      <div className="size-15 shrink-0 overflow-hidden rounded-xl bg-[#FFF8F1] p-1">
                        <ProductImage
                          src={line.kit.image}
                          alt={line.kit.title}
                          fallbackTitle={line.kit.title}
                          width={120}
                          height={120}
                          className="size-full object-contain"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-extrabold text-[#3A1D18]">
                          Crocá {line.kit.title}
                        </p>
                        <p className="text-xs text-[#7D6660] tabular-nums">
                          250 g · {formatBRL(line.kit.price)}
                        </p>
                      </div>
                      <div className="inline-flex items-center rounded-full border border-[#E3CFC5] bg-[#FFF8F1] p-0.5">
                        <button
                          type="button"
                          onClick={() => handleDrawerSetQty(line.id, line.qty - 1)}
                          aria-label={`Diminuir ${line.kit.title}`}
                          className="inline-flex size-7 items-center justify-center rounded-full text-sm font-bold text-[#3A1D18] hover:bg-white"
                        >
                          −
                        </button>
                        <span className="min-w-6 text-center text-xs font-extrabold tabular-nums text-[#3A1D18]">
                          {line.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDrawerSetQty(line.id, Math.min(20, line.qty + 1))}
                          aria-label={`Aumentar ${line.kit.title}`}
                          className="inline-flex size-7 items-center justify-center rounded-full text-sm font-bold text-[#3A1D18] hover:bg-white"
                        >
                          +
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {/* Adicionar sabor complementar rápido */}
              <div>
                <p className="text-xs font-bold text-[#6E5650]">Adicionar mais um sabor (250 g):</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {FLAVOR_PROFILES.map((f) => (
                    <button
                      key={f.kitId}
                      type="button"
                      onClick={() => handleDrawerAddFlavor(f.kitId)}
                      className="rounded-lg border border-[#EFDFD6] bg-white px-2.5 py-1 text-xs font-semibold text-[#3A1D18] transition-colors hover:border-[#C21A35] hover:text-[#C21A35]"
                    >
                      + {f.shortName}
                    </button>
                  ))}
                </div>
              </div>

              {/* Calculadora de prazo por CEP integrada */}
              <div className="rounded-2xl border border-[#EFDFD6] bg-white p-4">
                <label htmlFor="novidas-drawer-cep" className="block text-xs font-extrabold text-[#3A1D18]">
                  Calcular prazo de entrega pelo CEP
                </label>
                <input
                  id="novidas-drawer-cep"
                  type="text"
                  inputMode="numeric"
                  placeholder="00000-000"
                  value={cep}
                  onChange={(e) => setCep(formatCepMask(e.target.value))}
                  className="mt-2 h-10 w-full rounded-xl border border-[#DFC9BE] bg-[#FFF8F1] px-3.5 text-sm font-semibold tabular-nums text-[#3A1D18] outline-none focus:border-[#C21A35] focus:bg-white"
                />

                {cepInfo.status === "loading" && (
                  <p className="mt-2 text-xs text-[#6E5650]">Consultando prazo…</p>
                )}
                {cepInfo.status === "error" && (
                  <p className="mt-2 text-xs font-semibold text-[#C21A35]">
                    CEP não localizado. Você poderá ajustar no checkout.
                  </p>
                )}
                {cepInfo.status === "ok" && (
                  <div className="mt-3 space-y-1.5">
                    {cepInfo.city && (
                      <p className="text-xs font-bold text-[#1E7A4C]">
                        Entrega para {cepInfo.city} - {cepInfo.uf}
                      </p>
                    )}
                    {SHIPPING_METHODS.map((m) => {
                      const active = shippingMethod === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setShippingMethod(m.id as ShippingMethodId)}
                          className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs ${
                            active
                              ? "border-[#C21A35] bg-[#FDEEF0]/50"
                              : "border-[#EFDFD6] bg-[#FFF8F1]/60"
                          }`}
                        >
                          <span>
                            <strong className="block font-bold text-[#3A1D18]">{m.name}</strong>
                            <span className="text-[#6E5650]">{m.eta}</span>
                          </span>
                          <strong className={`tabular-nums ${m.price === 0 ? "text-[#1E7A4C]" : "text-[#3A1D18]"}`}>
                            {m.price === 0 ? "Grátis" : formatBRL(m.price)}
                          </strong>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Rodapé fixo do drawer com totais e botão Finalizar */}
            <div className="border-t border-[#EFDFD6] bg-white px-5 py-4">
              <div className="space-y-1.5 text-xs tabular-nums">
                <div className="flex justify-between text-[#523E39]">
                  <span>Subtotal ({drawerPixSummary.count} {drawerPixSummary.count === 1 ? "pacote" : "pacotes"})</span>
                  <span>{formatBRL(drawerPixSummary.subtotal)}</span>
                </div>
                <div className="flex items-baseline justify-between border-t border-[#F3E6DE] pt-2 text-sm">
                  <strong className="font-extrabold text-[#3A1D18]">Total</strong>
                  <strong className="text-xl font-extrabold text-[#C21A35]">
                    {formatBRL(drawerPixSummary.total)}
                  </strong>
                </div>
                <p className="text-right text-[11px] text-[#6E5650]">
                  no Pix ou em {MAX_INSTALLMENTS}x de {formatBRL(drawerCardSummary.installment)} no cartão
                </p>
              </div>

              <button
                type="button"
                disabled={drawerItems.length === 0}
                onClick={handleGoCheckout}
                className="mt-4 inline-flex h-13 w-full items-center justify-center rounded-full bg-[#1E7A4C] px-6 text-sm font-extrabold text-white shadow-md transition-colors hover:bg-[#16623C] disabled:opacity-45"
              >
                Finalizar meu pedido agora →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
