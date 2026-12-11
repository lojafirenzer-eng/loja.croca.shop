import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  Leaf,
  Package,
  RotateCcw,
  ShieldCheck,
  Truck,
  X,
} from "lucide-react";
import {
  COMPARISON_ROWS,
  LEGAL_FOOTER_INFO,
  PRESELL_FAQS,
  PRESELL_FLAVORS,
  PRESELL_KITS,
  QUIZ_QUESTIONS,
  SENSATIONS,
  buildQuizRecommendation,
  type QuizAnswersState,
  type QuizChocolateChoice,
  type QuizOccasionChoice,
  type QuizPackChoice,
} from "@/lib/presell-data";
import {
  CROCA_STORE_BASE_URL,
  CROCA_STORE_BUY_URL,
  buildStoreUrl,
} from "@/lib/presell-utm";

function useCurrentQuerySearch(): string {
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setSearch(window.location.search || "");
    }
  }, []);

  return search;
}

function SafeProductImage({
  src,
  alt,
  className,
  priority = false,
}: {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F4ECE3] text-[#2A1610] p-6 text-center ${className ?? ""}`}
        role="img"
        aria-label={alt}
      >
        <Package className="h-7 w-7 text-[#D92B4B] mb-2" aria-hidden="true" />
        <span className="font-display text-sm font-semibold">Crocá · 250 g</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function PresellPage() {
  const querySearch = useCurrentQuerySearch();

  // Helper memoizado que preserva automaticamente todos os parâmetros de query string (UTMs, fbclid, ttclid etc.)
  const toStore = useMemo(() => {
    return (url: string) => buildStoreUrl(url, querySearch);
  }, [querySearch]);

  const buyUrl = toStore(CROCA_STORE_BUY_URL);

  // Estado do Micro-Quiz de 3 perguntas
  const [quizStep, setQuizStep] = useState<1 | 2 | 3 | 4>(1);
  const [answers, setAnswers] = useState<QuizAnswersState>({
    chocolate: null,
    occasion: null,
    pack: null,
  });

  // Estado do FAQ enxuto
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const recommendation = useMemo(() => {
    if (!answers.chocolate || !answers.occasion || !answers.pack) {
      return null;
    }
    return buildQuizRecommendation({
      chocolate: answers.chocolate,
      occasion: answers.occasion,
      pack: answers.pack,
    });
  }, [answers]);

  function scrollToQuiz() {
    const el = document.getElementById("micro-quiz");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function handleSelectQ1(value: QuizChocolateChoice) {
    setAnswers((prev) => ({ ...prev, chocolate: value }));
    setQuizStep(2);
  }

  function handleSelectQ2(value: QuizOccasionChoice) {
    setAnswers((prev) => ({ ...prev, occasion: value }));
    setQuizStep(3);
  }

  function handleSelectQ3(value: QuizPackChoice) {
    setAnswers((prev) => ({ ...prev, pack: value }));
    setQuizStep(4);
  }

  function handleResetQuiz() {
    setAnswers({ chocolate: null, occasion: null, pack: null });
    setQuizStep(1);
  }

  function handlePrevStep() {
    if (quizStep === 2) setQuizStep(1);
    else if (quizStep === 3) setQuizStep(2);
    else if (quizStep === 4) setQuizStep(3);
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#2A1610] selection:bg-[#D92B4B]/15 selection:text-[#2A1610]">
      {/* 1. BARRA SUPERIOR FINA (AVISO EDITORIAL / BENEFÍCIO) */}
      <div className="w-full bg-[#2A1610] text-[#FAF7F2] px-4 py-2.5 text-center">
        <p className="mx-auto max-w-[920px] text-[12px] sm:text-[13px] font-medium leading-snug tracking-[0.01em]">
          🇧🇷 Correios Grátis para todo o Brasil · Despacho em até 24h úteis de SP
        </p>
      </div>

      {/* CABEÇALHO EDITORIAL MÍNIMO (SEM MENU COMPLEXO DE E-COMMERCE) */}
      <header className="mx-auto flex max-w-[920px] items-center justify-between px-4 pt-5 pb-2 sm:px-6">
        <a
          href={toStore(CROCA_STORE_BASE_URL)}
          aria-label="Crocá — Loja Oficial"
          className="inline-flex items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D92B4B]"
        >
          <img
            src="/croca/logo.svg"
            alt="Crocá"
            className="h-7 sm:h-8 w-auto"
            referrerPolicy="no-referrer"
          />
        </a>
        <span className="text-[12px] font-medium text-[#6B544B] whitespace-nowrap">
          Guia Oficial · 250 g
        </span>
      </header>

      <main className="mx-auto max-w-[920px] px-4 sm:px-6">
        {/* 2. HERO SECTION (ATENÇÃO IMEDIATA · MOBILE-FIRST 9:16) */}
        <section className="pt-4 pb-10 sm:pt-8 sm:pb-14">
          <div className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-center lg:gap-10">
            {/* Coluna editorial */}
            <div className="lg:col-span-6">
              <p className="text-[11px] sm:text-[12px] font-semibold tracking-[0.09em] text-[#D92B4B] uppercase">
                MORANGO INTEIRO LIOFILIZADO · 7 SABORES · 250 G
              </p>

              <h1
                className="mt-3 font-display text-[30px] leading-[1.12] font-semibold tracking-[-0.02em] text-[#2A1610] sm:text-[40px] lg:text-[44px]"
                style={{ textWrap: "balance" }}
              >
                O morango que estala por dentro e o chocolate que derrete por fora — sem precisar de geladeira.
              </h1>

              <p className="mt-4 text-[15px] sm:text-[16px] leading-[1.6] text-[#5C453D]">
                Entenda por que milhares de apaixonados por chocolate estão trocando bombons comuns pelos pacotes de{" "}
                <strong className="font-semibold text-[#2A1610]">250 g</strong> da Crocá (incluindo{" "}
                <strong className="font-semibold text-[#15803D]">2 versões Zero Açúcar &amp; Veganas</strong>).
              </p>

              {/* Bloco visual no mobile aparece antes do CTA para impacto imediato 9:16 */}
              <div className="mt-6 lg:hidden">
                <HeroVisualCard />
              </div>

              <div className="mt-6 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={scrollToQuiz}
                  className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[#D92B4B] px-6 py-3.5 text-[15px] font-bold tracking-[0.01em] text-white shadow-[0_8px_20px_-6px_rgba(217,43,75,0.45)] transition-all duration-150 hover:bg-[#BE1F3D] active:scale-[0.99] cursor-pointer"
                >
                  <span>DESCOBRIR MEU SABOR IDEAL</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>

                <div className="text-center lg:text-left">
                  <a
                    href={buyUrl}
                    className="inline-flex min-h-[40px] items-center justify-center text-[13px] font-medium text-[#5C453D] underline decoration-[#D6C8BA] underline-offset-4 transition-colors hover:text-[#2A1610] hover:decoration-[#2A1610]"
                  >
                    Já sei qual quero: ir direto para a loja oficial
                  </a>
                </div>
              </div>

              {/* Micro-fatos objetivos abaixo do CTA */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-[#EFE7DC] pt-4 text-[12px] text-[#5C453D] lg:justify-start">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#15803D]">
                  <Truck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Correios Grátis Brasil
                </span>
                <span aria-hidden="true" className="text-[#D6C8BA]">·</span>
                <span className="tabular-nums">Pix ou 5x de R$ 7,18</span>
                <span aria-hidden="true" className="text-[#D6C8BA]">·</span>
                <span>Garantia 7 dias (CDC)</span>
              </div>
            </div>

            {/* Bloco visual principal no desktop */}
            <div className="hidden lg:col-span-6 lg:block">
              <HeroVisualCard />
            </div>
          </div>
        </section>

        {/* 3. BLOCO "UMA MORDIDA, TRÊS SENSAÇÕES" (PROVA SENSORIAL RÁPIDA) */}
        <section className="border-t border-[#EFE7DC] py-10 sm:py-14">
          <div className="flex flex-col gap-6 lg:grid lg:grid-cols-12 lg:items-center lg:gap-8">
            <div className="lg:col-span-7">
              <p className="text-[12px] font-semibold tracking-[0.06em] text-[#D92B4B] uppercase">
                Prova sensorial
              </p>
              <h2
                className="mt-1.5 font-display text-[26px] leading-[1.18] font-semibold text-[#2A1610] sm:text-[32px]"
                style={{ textWrap: "balance" }}
              >
                Uma Mordida, Três Sensações
              </h2>
              <p className="mt-2.5 text-[15px] leading-relaxed text-[#5C453D]">
                Não é bala, não é geleia e não é morango murchinho. É a fruta inteira liofilizada envolta em chocolate de verdade.
              </p>

              <div className="mt-5 space-y-3">
                {SENSATIONS.map((item) => (
                  <div
                    key={item.num}
                    className="flex items-start gap-4 rounded-xl border border-[#EFE7DC] bg-white p-4"
                  >
                    <span className="font-display text-[15px] font-bold tabular-nums text-[#D92B4B] shrink-0 pt-0.5">
                      {item.num}
                    </span>
                    <div>
                      <h3 className="text-[15px] font-bold text-[#2A1610]">
                        {item.num} · {item.title}
                      </h3>
                      <p className="mt-1 text-[14px] leading-relaxed text-[#5C453D]">
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Fotografia macro real do corte ao meio */}
            <div className="lg:col-span-5">
              <figure className="overflow-hidden rounded-2xl border border-[#EFE7DC] bg-white">
                <div className="aspect-square w-full overflow-hidden bg-[#F5EFE8]">
                  <SafeProductImage
                    src="/croca/embalagens/pov-corte.webp"
                    alt="Corte ao meio de um morango inteiro liofilizado Crocá dentro da casquinha de chocolate"
                    className="h-full w-full object-cover"
                  />
                </div>
                <figcaption className="px-4 py-3 text-[12px] leading-relaxed text-[#5C453D]">
                  <strong className="font-semibold text-[#2A1610]">Morango inteiro por dentro:</strong>{" "}
                  cor vibrante, textura aerada e zero água solta.
                </figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* 4. COMPARATIVO RÁPIDO (POR QUE NÃO DERRETE NEM ESTRAGA NA BOLSA?) */}
        <section className="border-t border-[#EFE7DC] py-10 sm:py-14">
          <div className="max-w-[680px]">
            <p className="text-[12px] font-semibold tracking-[0.06em] text-[#D92B4B] uppercase">
              Liofilização em baixa pressão
            </p>
            <h2
              className="mt-1.5 font-display text-[26px] leading-[1.18] font-semibold text-[#2A1610] sm:text-[32px]"
              style={{ textWrap: "balance" }}
            >
              Por que não murcha nem estraga na bolsa?
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#5C453D]">
              A liofilização congela o morango inteiro e retira a água em baixa pressão sem cozinhar a fruta. O resultado mantém formato, cor e o azedinho natural com textura leve que estala na mordida — dispensando geladeira.
            </p>
          </div>

          <div className="mt-6 overflow-hidden rounded-2xl border border-[#EFE7DC] bg-white">
            <div className="grid grid-cols-12 border-b border-[#EFE7DC] bg-[#F7F1E8] px-4 py-3 text-[12px] font-bold tracking-[0.02em] text-[#2A1610] sm:px-6 sm:text-[13px]">
              <div className="col-span-3 sm:col-span-3">Critério</div>
              <div className="col-span-5 sm:col-span-5 text-[#15803D]">Crocá (Liofilizado)</div>
              <div className="col-span-4 sm:col-span-4 text-[#6B544B]">Morango Fresco</div>
            </div>

            <div className="divide-y divide-[#EFE7DC]">
              {COMPARISON_ROWS.map((row) => (
                <div
                  key={row.criterion}
                  className="grid grid-cols-12 items-start gap-2 px-4 py-3.5 text-[13px] leading-snug sm:px-6 sm:py-4 sm:text-[14px]"
                >
                  <div className="col-span-3 font-semibold text-[#2A1610]">
                    {row.criterion}
                  </div>
                  <div className="col-span-5 flex items-start gap-1.5 font-medium text-[#2A1610]">
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]"
                      aria-hidden="true"
                    />
                    <span>{row.croca}</span>
                  </div>
                  <div className="col-span-4 flex items-start gap-1.5 text-[#6B544B]">
                    <X
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#B45353]"
                      aria-hidden="true"
                    />
                    <span>{row.fresh}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 5. MICRO-QUIZ INTERATIVO DE 3 PERGUNTAS */}
        <section
          id="micro-quiz"
          className="scroll-mt-4 border-t border-[#EFE7DC] py-10 sm:py-14"
        >
          <div className="mx-auto max-w-[640px] rounded-2xl border border-[#EFE7DC] bg-white p-5 sm:p-8 shadow-[0_10px_30px_-15px_rgba(42,22,16,0.08)]">
            <div className="text-center">
              <p className="text-[12px] font-semibold tracking-[0.06em] text-[#D92B4B] uppercase">
                Recomendação personalizada
              </p>
              <h2
                className="mt-1.5 font-display text-[25px] leading-[1.18] font-semibold text-[#2A1610] sm:text-[31px]"
                style={{ textWrap: "balance" }}
              >
                Descubra seu Crocá Ideal em 15 segundos
              </h2>
            </div>

            {/* Barra de progresso limpa */}
            <div className="mt-6">
              <div className="flex items-center justify-between text-[12px] font-medium text-[#6B544B] tabular-nums">
                <span>
                  {quizStep <= 3
                    ? `Pergunta ${quizStep} de 3`
                    : "Resultado pronto"}
                </span>
                <span>
                  {quizStep === 1
                    ? "33%"
                    : quizStep === 2
                      ? "66%"
                      : "100%"}
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#F3ECE2]">
                <div
                  className="h-full rounded-full bg-[#D92B4B] transition-all duration-200"
                  style={{
                    width:
                      quizStep === 1
                        ? "33%"
                        : quizStep === 2
                          ? "66%"
                          : "100%",
                  }}
                />
              </div>
            </div>

            {/* PERGUNTA 1 */}
            {quizStep === 1 && (
              <div className="mt-6">
                <h3 className="text-[17px] sm:text-[19px] font-bold leading-snug text-[#2A1610]">
                  1. {QUIZ_QUESTIONS.q1.question}
                </h3>
                <div className="mt-4 space-y-2.5">
                  {QUIZ_QUESTIONS.q1.options.map((opt) => {
                    const selected = answers.chocolate === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleSelectQ1(opt.value)}
                        className={`flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left transition-all duration-150 cursor-pointer ${
                          selected
                            ? "border-[#D92B4B] bg-[#FFF5F7]"
                            : "border-[#EFE7DC] bg-[#FAF7F2]/60 hover:border-[#D92B4B]/60 hover:bg-white"
                        }`}
                      >
                        <div>
                          <span className="block text-[15px] font-semibold text-[#2A1610]">
                            {opt.label}
                          </span>
                          <span className="mt-0.5 block text-[13px] text-[#5C453D]">
                            {opt.hint}
                          </span>
                        </div>
                        <ArrowRight
                          className="h-4 w-4 shrink-0 text-[#D92B4B]"
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* PERGUNTA 2 */}
            {quizStep === 2 && (
              <div className="mt-6">
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="mb-3 inline-flex items-center gap-1 text-[13px] font-medium text-[#5C453D] hover:text-[#2A1610] cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Voltar para a pergunta 1
                </button>
                <h3 className="text-[17px] sm:text-[19px] font-bold leading-snug text-[#2A1610]">
                  2. {QUIZ_QUESTIONS.q2.question}
                </h3>
                <div className="mt-4 space-y-2.5">
                  {QUIZ_QUESTIONS.q2.options.map((opt) => {
                    const selected = answers.occasion === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleSelectQ2(opt.value)}
                        className={`flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left transition-all duration-150 cursor-pointer ${
                          selected
                            ? "border-[#D92B4B] bg-[#FFF5F7]"
                            : "border-[#EFE7DC] bg-[#FAF7F2]/60 hover:border-[#D92B4B]/60 hover:bg-white"
                        }`}
                      >
                        <div>
                          <span className="block text-[15px] font-semibold text-[#2A1610]">
                            {opt.label}
                          </span>
                          <span className="mt-0.5 block text-[13px] text-[#5C453D]">
                            {opt.hint}
                          </span>
                        </div>
                        <ArrowRight
                          className="h-4 w-4 shrink-0 text-[#D92B4B]"
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* PERGUNTA 3 */}
            {quizStep === 3 && (
              <div className="mt-6">
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="mb-3 inline-flex items-center gap-1 text-[13px] font-medium text-[#5C453D] hover:text-[#2A1610] cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Voltar para a pergunta 2
                </button>
                <h3 className="text-[17px] sm:text-[19px] font-bold leading-snug text-[#2A1610]">
                  3. {QUIZ_QUESTIONS.q3.question}
                </h3>
                <div className="mt-4 space-y-2.5">
                  {QUIZ_QUESTIONS.q3.options.map((opt) => {
                    const selected = answers.pack === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleSelectQ3(opt.value)}
                        className={`flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left transition-all duration-150 cursor-pointer ${
                          selected
                            ? "border-[#D92B4B] bg-[#FFF5F7]"
                            : "border-[#EFE7DC] bg-[#FAF7F2]/60 hover:border-[#D92B4B]/60 hover:bg-white"
                        }`}
                      >
                        <div>
                          <span className="block text-[15px] font-semibold text-[#2A1610]">
                            {opt.label}
                          </span>
                          <span className="mt-0.5 block text-[13px] tabular-nums text-[#5C453D]">
                            {opt.hint}
                          </span>
                        </div>
                        <ArrowRight
                          className="h-4 w-4 shrink-0 text-[#D92B4B]"
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TELA DE RESULTADO PERSONALIZADO */}
            {quizStep === 4 && recommendation && (
              <div className="mt-6">
                <div className="rounded-2xl border border-[#EFE7DC] bg-[#FAF7F2] p-4 sm:p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="mx-auto w-36 shrink-0 overflow-hidden rounded-xl border border-[#EFE7DC] bg-white p-2 sm:mx-0 sm:w-40">
                      <SafeProductImage
                        src={recommendation.image}
                        alt={recommendation.imageAlt}
                        className="aspect-square w-full object-contain"
                      />
                    </div>

                    <div className="flex-1 text-center sm:text-left">
                      <div className="flex flex-wrap items-center justify-center gap-2 text-[12px] font-semibold sm:justify-start">
                        <span className="text-[#D92B4B] uppercase tracking-[0.05em]">
                          Sua escolha ideal
                        </span>
                        {recommendation.discountBadge && (
                          <>
                            <span aria-hidden="true" className="text-[#D6C8BA]">·</span>
                            <span className="text-[#15803D]">{recommendation.discountBadge}</span>
                          </>
                        )}
                      </div>

                      <h3 className="mt-1 font-display text-[22px] font-semibold leading-tight text-[#2A1610] sm:text-[25px]">
                        {recommendation.headline}
                      </h3>

                      <p className="mt-1 text-[13px] font-medium text-[#5C453D]">
                        {recommendation.flavorSuggestion}
                      </p>

                      {recommendation.isZeroVegan && (
                        <p className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-[#BBF7D0] bg-[#ECFDF5] px-2.5 py-1 text-[12px] font-semibold text-[#15803D]">
                          <Leaf className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          Opções Zero Açúcar &amp; Veganas disponíveis
                        </p>
                      )}

                      <div className="mt-3 border-t border-[#EFE7DC] pt-3">
                        <div className="flex flex-wrap items-baseline justify-center gap-2 sm:justify-start">
                          <span className="text-[28px] font-extrabold leading-none tabular-nums text-[#2A1610]">
                            {recommendation.price}
                          </span>
                          <span className="text-[13px] font-medium tabular-nums text-[#5C453D]">
                            ({recommendation.perPackNote})
                          </span>
                        </div>
                        <p className="mt-1 text-[13px] tabular-nums text-[#5C453D]">
                          {recommendation.installmentNote}
                        </p>
                      </div>
                    </div>
                  </div>

                  <p className="mt-4 border-t border-[#EFE7DC] pt-3.5 text-[14px] leading-relaxed text-[#5C453D]">
                    {recommendation.rationale}
                  </p>

                  {/* Selos de benefício verde esmeralda e pagamento */}
                  <div className="mt-4 flex flex-wrap items-center gap-2 text-[12px] font-semibold">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#BBF7D0] bg-[#ECFDF5] px-3 py-1.5 text-[#15803D]">
                      <Truck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      Correios Grátis para todo o Brasil
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#EFE7DC] bg-white px-3 py-1.5 text-[#2A1610]">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#15803D]" aria-hidden="true" />
                      Pix ou 5x sem juros pelo mesmo preço
                    </span>
                  </div>
                </div>

                {/* Botão CTA pulsante de alto contraste com repasse automático de UTMs */}
                <a
                  href={buyUrl}
                  className="presell-cta-pulse mt-5 inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl bg-[#D92B4B] px-6 py-4 text-center text-[15px] font-bold tracking-[0.01em] text-white transition-colors duration-150 hover:bg-[#BE1F3D]"
                >
                  <span>GARANTIR MEU CROCÁ NA LOJA OFICIAL</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>

                <div className="mt-3 flex items-center justify-between text-[13px]">
                  <button
                    type="button"
                    onClick={handlePrevStep}
                    className="inline-flex min-h-[40px] items-center gap-1 font-medium text-[#5C453D] hover:text-[#2A1610] cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    Alterar kit
                  </button>
                  <button
                    type="button"
                    onClick={handleResetQuiz}
                    className="inline-flex min-h-[40px] items-center gap-1.5 font-medium text-[#5C453D] hover:text-[#2A1610] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Refazer quiz
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 6. VITRINE COMPACTA DOS 7 SABORES + KITS PROGRESSIVOS */}
        <section className="border-t border-[#EFE7DC] py-10 sm:py-14">
          {/* 7 Sabores Oficiais */}
          <div>
            <p className="text-[12px] font-semibold tracking-[0.06em] text-[#D92B4B] uppercase">
              Linha Oficial · Pacotes selados de 250 g
            </p>
            <h2
              className="mt-1.5 font-display text-[26px] leading-[1.18] font-semibold text-[#2A1610] sm:text-[32px]"
              style={{ textWrap: "balance" }}
            >
              Conheça os 7 sabores da Crocá
            </h2>
            <p className="mt-2 text-[15px] text-[#5C453D] tabular-nums">
              Todos os sabores em pacote de 250 g por{" "}
              <strong className="font-semibold text-[#2A1610]">R$ 35,89</strong> (Pix ou até 5x de R$ 7,18 no cartão, pelo mesmo preço).
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 sm:gap-4">
              {PRESELL_FLAVORS.map((flavor) => (
                <a
                  key={flavor.id}
                  href={buyUrl}
                  className="group flex flex-col overflow-hidden rounded-xl border border-[#EFE7DC] bg-white p-3 transition-colors duration-150 hover:border-[#D92B4B]/60"
                >
                  <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-[#FAF7F2] p-2">
                    <SafeProductImage
                      src={flavor.image}
                      alt={flavor.alt}
                      className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                  </div>

                  <div className="mt-3 flex flex-1 flex-col">
                    {flavor.isZeroVegan ? (
                      <span className="mb-1.5 inline-flex w-fit items-center gap-1 rounded border border-[#BBF7D0] bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold tracking-[0.03em] text-[#15803D]">
                        <Leaf className="h-3 w-3 shrink-0" aria-hidden="true" />
                        ZERO AÇÚCAR &amp; VEGANO
                      </span>
                    ) : flavor.highlightTag ? (
                      <span className="mb-1 text-[11px] font-semibold text-[#D92B4B]">
                        {flavor.highlightTag}
                      </span>
                    ) : null}

                    <h3 className="text-[14px] sm:text-[15px] font-bold leading-snug text-[#2A1610]">
                      {flavor.name}
                    </h3>
                    <p className="mt-1 flex-1 text-[12px] sm:text-[13px] leading-snug text-[#5C453D]">
                      {flavor.shortNote}
                    </p>

                    <div className="mt-3 flex items-center justify-between border-t border-[#EFE7DC] pt-2.5 text-[12px] tabular-nums">
                      <span className="font-bold text-[#2A1610]">R$ 35,89</span>
                      <span className="font-semibold text-[#D92B4B] group-hover:underline">
                        Ver na loja →
                      </span>
                    </div>
                  </div>
                </a>
              ))}
            </div>
          </div>

          {/* Kits com Desconto Progressivo */}
          <div className="mt-12 border-t border-[#EFE7DC] pt-10">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[12px] font-semibold tracking-[0.06em] text-[#15803D] uppercase">
                  Desconto progressivo automático
                </p>
                <h2
                  className="mt-1 font-display text-[25px] leading-[1.18] font-semibold text-[#2A1610] sm:text-[30px]"
                  style={{ textWrap: "balance" }}
                >
                  Economize até 20% nos Kits Oficiais
                </h2>
              </div>
              <p className="text-[13px] font-medium text-[#15803D]">
                Correios Grátis em qualquer kit
              </p>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {PRESELL_KITS.map((kit) => {
                const isFeatured = kit.id === "trio" || kit.id === "degustacao-7";
                return (
                  <a
                    key={kit.id}
                    href={buyUrl}
                    className={`group flex flex-col justify-between rounded-2xl border bg-white p-5 transition-colors duration-150 ${
                      isFeatured
                        ? "border-[#D92B4B]/45 hover:border-[#D92B4B]"
                        : "border-[#EFE7DC] hover:border-[#D92B4B]/60"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[12px] font-bold">
                        <span className="text-[#15803D] tabular-nums">
                          {kit.packs} pacotes · {kit.discountLabel}
                        </span>
                        {kit.badge && (
                          <span className="text-[#D92B4B]">{kit.badge}</span>
                        )}
                      </div>

                      <h3 className="mt-1.5 font-display text-[20px] font-semibold text-[#2A1610]">
                        {kit.name}
                      </h3>
                      <p className="mt-1 text-[13px] leading-relaxed text-[#5C453D]">
                        {kit.description}
                      </p>
                    </div>

                    <div className="mt-4 flex items-end justify-between gap-3 border-t border-[#EFE7DC] pt-4">
                      <div>
                        <p className="text-[24px] font-extrabold leading-none tabular-nums text-[#2A1610]">
                          {kit.totalPrice}
                        </p>
                        <p className="mt-1 text-[12px] font-medium tabular-nums text-[#15803D]">
                          {kit.unitPriceLabel}
                        </p>
                        <p className="mt-0.5 text-[11px] tabular-nums text-[#6B544B]">
                          {kit.installmentLabel}
                        </p>
                      </div>

                      <span className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#D92B4B] px-4 py-2 text-[13px] font-bold text-white whitespace-nowrap shrink-0 transition-colors group-hover:bg-[#BE1F3D]">
                        Escolher kit
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        </section>

        {/* 7. FAQ ENXUTO (QUEBRA DE OBJEÇÕES ANTES DO CLIQUE) */}
        <section className="border-t border-[#EFE7DC] py-10 sm:py-14">
          <div className="mx-auto max-w-[700px]">
            <p className="text-[12px] font-semibold tracking-[0.06em] text-[#D92B4B] uppercase">
              Dúvidas frequentes
            </p>
            <h2
              className="mt-1.5 font-display text-[26px] leading-[1.18] font-semibold text-[#2A1610] sm:text-[31px]"
              style={{ textWrap: "balance" }}
            >
              Tudo o que você precisa saber antes de pedir
            </h2>

            <div className="mt-6 divide-y divide-[#EFE7DC] rounded-2xl border border-[#EFE7DC] bg-white">
              {PRESELL_FAQS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={item.question}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="flex min-h-[56px] w-full items-center justify-between gap-4 px-5 py-4 text-left text-[15px] font-semibold text-[#2A1610] transition-colors hover:bg-[#FAF7F2]/60 cursor-pointer"
                    >
                      <span>{item.question}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#5C453D] transition-transform duration-150 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-[14px] leading-relaxed text-[#5C453D]">
                        {item.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* CTA final pós-FAQ */}
            <div className="mt-8 text-center">
              <a
                href={buyUrl}
                className="inline-flex min-h-[54px] w-full max-w-[420px] items-center justify-center gap-2 rounded-xl bg-[#D92B4B] px-6 py-3.5 text-[15px] font-bold text-white shadow-[0_8px_20px_-6px_rgba(217,43,75,0.45)] transition-colors duration-150 hover:bg-[#BE1F3D]"
              >
                <span>IR PARA A LOJA OFICIAL CROCÁ</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
              <p className="mt-2.5 text-[12px] text-[#5C453D] tabular-nums">
                Correios Grátis para todo o Brasil · Despacho de SP em até 24h úteis · Garantia de 7 dias (CDC)
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* 8. RODAPÉ INSTITUCIONAL & COMPLIANCE */}
      <footer className="border-t border-[#EFE7DC] bg-[#F3ECE2]/65 px-4 py-10 text-[#5C453D] sm:px-6">
        <div className="mx-auto max-w-[920px] space-y-5 text-[12px] leading-relaxed">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <img
              src="/croca/logo.svg"
              alt="Crocá"
              className="h-6 w-auto self-start"
              referrerPolicy="no-referrer"
            />
            <nav
              aria-label="Links institucionais"
              className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] font-medium text-[#2A1610]"
            >
              <a
                href={toStore("https://www.croca.shop/politica-de-privacidade")}
                className="hover:text-[#D92B4B] hover:underline whitespace-nowrap"
              >
                Política de Privacidade
              </a>
              <a
                href={toStore("https://www.croca.shop/termos-e-condicoes")}
                className="hover:text-[#D92B4B] hover:underline whitespace-nowrap"
              >
                Termos de Uso
              </a>
              <a
                href={toStore("https://www.croca.shop/garantia")}
                className="hover:text-[#D92B4B] hover:underline whitespace-nowrap"
              >
                Trocas e Devoluções
              </a>
              <a
                href={toStore(CROCA_STORE_BASE_URL)}
                className="hover:text-[#D92B4B] hover:underline whitespace-nowrap"
              >
                Loja Oficial
              </a>
            </nav>
          </div>

          <div className="border-t border-[#E5DACE] pt-4 space-y-1.5">
            <p className="font-semibold text-[#2A1610]">
              {LEGAL_FOOTER_INFO.legalName} · CNPJ: {LEGAL_FOOTER_INFO.cnpj}
            </p>
            <p>{LEGAL_FOOTER_INFO.address}</p>
            <p>
              Atendimento:{" "}
              <a
                href={`mailto:${LEGAL_FOOTER_INFO.contactEmail}`}
                className="underline hover:text-[#2A1610]"
              >
                {LEGAL_FOOTER_INFO.contactEmail}
              </a>{" "}
              ·{" "}
              <a
                href={`mailto:${LEGAL_FOOTER_INFO.salesEmail}`}
                className="underline hover:text-[#2A1610]"
              >
                {LEGAL_FOOTER_INFO.salesEmail}
              </a>{" "}
              · WhatsApp{" "}
              <a
                href={LEGAL_FOOTER_INFO.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-[#2A1610] tabular-nums"
              >
                {LEGAL_FOOTER_INFO.whatsappDisplay}
              </a>
            </p>
            <p className="pt-2 text-[11px] text-[#6B544B]">
              Conteúdo informativo e comercial sobre alimentos Crocá (pacotes selados de 250 g com peso líquido, ingredientes e alergênicos descritos no rótulo). Direito de arrependimento garantido em até 7 dias corridos após o recebimento, conforme o art. 49 do Código de Defesa do Consumidor (CDC).
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function HeroVisualCard() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#EFE7DC] bg-white p-3 sm:p-4">
      <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#FAF7F2]">
        <SafeProductImage
          src="/croca/embalagens/linha-completa.webp"
          alt="Linha oficial Crocá com os 7 sabores de morango inteiro liofilizado com chocolate em pacotes selados de 250 g"
          className="h-full w-full object-contain p-2 sm:p-3"
          priority
        />
      </div>

      {/* Badge flutuante de preço oficial */}
      <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[#EFE7DC] bg-[#FAF7F2] px-4 py-2.5 sm:absolute sm:right-5 sm:bottom-5 sm:left-5 sm:mt-0 sm:bg-white/95 sm:backdrop-blur-xs">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums">
          <span className="text-[16px] sm:text-[17px] font-extrabold text-[#D92B4B]">
            R$ 35,89
          </span>
          <span className="text-[12px] sm:text-[13px] font-semibold text-[#2A1610]">
            · Mesmo preço no Pix ou 5x
          </span>
        </div>
        <span className="hidden sm:inline text-[11px] font-semibold text-[#15803D] whitespace-nowrap">
          250 g · Frete Grátis
        </span>
      </div>
    </div>
  );
}
