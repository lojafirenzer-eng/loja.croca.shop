import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { StoreChrome } from "@/components/store/StoreChrome";
import { ProductImage } from "@/components/store/ProductImage";
import {
  BRAND_TRANSPARENCY_PILLARS,
  STRAWBERRY_CLASSIC,
  findCatalogProductBySlug,
  getRelatedProducts,
  type CatalogProductRecord,
} from "@/lib/catalog";
import { DISPATCH_ORIGIN } from "@/lib/cart";

const WAITLIST_KEY = "croca-waitlist-v1";

function saveWaitlistEntry(slug: string, email: string): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(WAITLIST_KEY);
    const list: { slug: string; email: string; savedAt: string }[] = raw ? JSON.parse(raw) : [];
    const exists = list.some((entry) => entry.slug === slug && entry.email.toLowerCase() === email.toLowerCase());
    if (!exists) {
      list.push({ slug, email: email.trim().toLowerCase(), savedAt: new Date().toISOString() });
      window.localStorage.setItem(WAITLIST_KEY, JSON.stringify(list));
    }
  } catch {
    /* ignore storage errors */
  }
}

export const Route = createFileRoute("/produto/$slug")({
  head: ({ params }) => {
    const product = findCatalogProductBySlug(params.slug);
    if (!product) {
      return {
        meta: [
          { title: "Produto não encontrado | Crocá" },
          { name: "description", content: "Explore todos os produtos disponíveis na loja oficial Crocá." },
        ],
      };
    }
    return {
      meta: [
        { title: `${product.seoTitle} (Pré-lançamento)` },
        { name: "description", content: product.seoDescription },
        { property: "og:title", content: `${product.seoTitle} (Pré-lançamento)` },
        { property: "og:description", content: product.seoDescription },
        { property: "og:type", content: "product" },
        { property: "og:image", content: product.mainImage },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: `${product.seoTitle} (Pré-lançamento)` },
        { name: "twitter:description", content: product.seoDescription },
      ],
    };
  },
  component: ProductDetailRoute,
});

function buildProductJsonLd(product: CatalogProductRecord) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.id,
    category: product.category,
    brand: {
      "@type": "Brand",
      name: "Crocá",
    },
    image: product.gallery.map((g) => g.src),
    description: product.fullDescription,
    offers: {
      "@type": "Offer",
      priceCurrency: "BRL",
      availability: "https://schema.org/OutOfStock",
      url: `/produto/${product.slug}`,
    },
  };
}

function ProductDetailRoute() {
  const { slug } = Route.useParams();
  const product = findCatalogProductBySlug(slug);

  if (!product) {
    return (
      <StoreChrome activeNav="produtos">
        <section className="mx-auto max-w-xl px-4 py-20 text-center">
          <p className="text-xs font-bold tracking-[0.08em] text-[#C21A35]">Catálogo Crocá</p>
          <h1 className="mt-2 text-3xl font-extrabold text-[#3A1D18]">Produto não encontrado</h1>
          <p className="mt-3 text-sm leading-relaxed text-[#6E5650]">
            O link que você acessou não corresponde a um produto ativo. Veja os produtos disponíveis e os próximos lançamentos no catálogo.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              to="/produtos"
              className="inline-flex h-12 items-center justify-center rounded-full bg-[#C21A35] px-6 text-sm font-bold text-white transition-colors hover:bg-[#3A1D18]"
            >
              Ver todos os produtos
            </Link>
            <a
              href="/"
              className="inline-flex h-12 items-center justify-center rounded-full border border-[#EFDFD6] bg-white px-6 text-sm font-bold text-[#3A1D18] transition-colors hover:border-[#C21A35]"
            >
              Ir para a página inicial
            </a>
          </div>
        </section>
      </StoreChrome>
    );
  }

  return <ProductDetailView key={product.slug} product={product} />;
}

function ProductDetailView({ product }: { product: CatalogProductRecord }) {
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [activeStep, setActiveStep] = useState(0);
  const [waitlistEmail, setWaitlistEmail] = useState("");
  const [waitlistSaved, setWaitlistSaved] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [product.slug]);

  const galleryCount = product.gallery.length;
  const currentImage = product.gallery[activeImgIdx] ?? product.gallery[0];
  const currentProcessStep = product.howItIsMade.steps[activeStep] ?? product.howItIsMade.steps[0];
  const related = getRelatedProducts(product);

  const handleWaitlistSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = waitlistEmail.trim();
    if (!trimmed || !trimmed.includes("@")) return;
    saveWaitlistEntry(product.slug, trimmed);
    setWaitlistSaved(true);
    setWaitlistEmail("");
  };

  const stepGallery = (delta: number) => {
    if (galleryCount <= 1) return;
    setActiveImgIdx((prev) => (prev + delta + galleryCount) % galleryCount);
  };

  const jsonLd = buildProductJsonLd(product);

  const specRows: { label: string; value: string; pending?: boolean }[] = [
    { label: "Nome comercial", value: product.name },
    { label: "Categoria", value: product.category },
    { label: "Status de venda", value: "Pré-lançamento · Vendas temporariamente suspensas até aprovação do rótulo", pending: true },
    { label: "Peso líquido", value: `${product.weight} — aguardando confirmação definitiva`, pending: true },
    ...(product.preparationNote
      ? [{ label: "Preparo da fruta", value: product.preparationNote, pending: true }]
      : []),
    {
      label: "Ingredientes",
      value: product.ingredients ?? "Pendente de confirmação oficial com o fornecedor",
      pending: !product.ingredients,
    },
    {
      label: "Informações nutricionais",
      value: product.nutritionalInfo ?? "Pendente de confirmação oficial com o fornecedor",
      pending: !product.nutritionalInfo,
    },
    {
      label: "Alergênicos",
      value: product.allergens ?? "Pendente de confirmação oficial — vendas liberadas apenas após rotulagem definitiva",
      pending: !product.allergens,
    },
    {
      label: "Validade",
      value: product.shelfLife ?? "Pendente de confirmação oficial",
      pending: !product.shelfLife,
    },
    {
      label: "Conservação",
      value: product.storage ?? "Pendente de confirmação oficial",
      pending: !product.storage,
    },
  ];

  return (
    <StoreChrome activeNav="produtos" extraBottomPadding>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* 1. Breadcrumb */}
      <div className="mx-auto max-w-[1160px] px-4 pt-5 sm:px-6 sm:pt-6">
        <nav aria-label="Navegação estrutural" className="flex flex-wrap items-center gap-2 text-xs text-[#7D6660] sm:text-sm">
          <a href="/" className="transition-colors hover:text-[#C21A35]">
            Início
          </a>
          <span aria-hidden="true">/</span>
          <Link to="/produtos" className="transition-colors hover:text-[#C21A35]">
            Produtos
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-[#7D6660]">{product.category}</span>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-[#3A1D18]">{product.name}</span>
        </nav>
      </div>

      {/* 2. Área principal (Galeria + Aviso de Pré-lançamento / Lista de espera) */}
      <section className="mx-auto max-w-[1160px] px-4 pb-12 pt-4 sm:px-6 md:pb-16 md:pt-7" aria-labelledby="titulo-produto">
        <div className="grid items-start gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
          {/* Galeria */}
          <div className="lg:sticky lg:top-24">
            <div className="relative aspect-square w-full overflow-hidden rounded-3xl border border-[#EFDFD6] bg-white p-3 shadow-[0_8px_24px_rgb(58_29_24_/_0.05)] sm:p-5">
              {currentImage && (
                <ProductImage
                  src={currentImage.src}
                  alt={currentImage.alt}
                  fallbackTitle={product.name}
                  width={900}
                  height={900}
                  loading="eager"
                  className={`size-full rounded-2xl ${
                    activeImgIdx === 0 ? "object-contain" : "object-cover"
                  }`}
                />
              )}

              {galleryCount > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => stepGallery(-1)}
                    aria-label="Foto anterior"
                    className="absolute left-3 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#EFDFD6] bg-white/90 text-[#3A1D18] shadow-xs backdrop-blur-xs transition-colors hover:border-[#C21A35] hover:text-[#C21A35] sm:left-4 sm:size-10"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M15 18l-6-6 6-6" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => stepGallery(1)}
                    aria-label="Próxima foto"
                    className="absolute right-3 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#EFDFD6] bg-white/90 text-[#3A1D18] shadow-xs backdrop-blur-xs transition-colors hover:border-[#C21A35] hover:text-[#C21A35] sm:right-4 sm:size-10"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                  </button>
                  <span
                    className="absolute bottom-4 right-4 rounded-full bg-[#3A1D18]/80 px-2.5 py-1 text-[11px] font-bold tabular-nums text-[#FFF8F1] backdrop-blur-xs sm:bottom-6 sm:right-6"
                    aria-live="polite"
                  >
                    {activeImgIdx + 1} / {galleryCount}
                  </span>
                </>
              )}
            </div>

            <div className="mt-3 grid grid-cols-6 gap-1.5 sm:gap-2.5" role="group" aria-label="Galeria de fotos do produto">
              {product.gallery.map((item, idx) => {
                const active = idx === activeImgIdx;
                return (
                  <button
                    key={item.src + idx}
                    type="button"
                    onClick={() => setActiveImgIdx(idx)}
                    aria-label={`Ver imagem ${idx + 1} de ${galleryCount}: ${item.caption}`}
                    aria-current={active ? "true" : undefined}
                    className={`aspect-square w-full overflow-hidden rounded-xl border-2 bg-white p-0.5 transition-all sm:p-1 ${
                      active
                        ? "border-[#C21A35] shadow-xs"
                        : "border-[#EFDFD6] opacity-75 hover:border-[#C21A35]/50 hover:opacity-100"
                    }`}
                  >
                    <ProductImage
                      src={item.src}
                      alt=""
                      fallbackTitle={product.name}
                      width={140}
                      height={140}
                      className={`size-full rounded-lg ${idx === 0 ? "object-contain" : "object-cover"}`}
                    />
                  </button>
                );
              })}
            </div>
            {currentImage && (
              <p className="mt-2 text-xs text-[#7D6660]">{currentImage.caption}</p>
            )}
          </div>

          {/* Coluna de pré-lançamento e lista de aviso */}
          <div id="avisar-lancamento" className="scroll-mt-24">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#7D6660] sm:text-[13px]">
              <span className="text-[#C21A35]">Pré-lançamento · Em breve</span>
              <span aria-hidden="true">·</span>
              <span>{product.category}</span>
            </div>

            <p className="mt-2 text-sm font-bold text-[#3A1D18]">{product.name}</p>

            <h1
              id="titulo-produto"
              className="mt-1.5 text-[clamp(1.75rem,3.4vw,2.65rem)] font-extrabold leading-[1.1] tracking-[-0.025em] text-[#3A1D18]"
              style={{ textWrap: "balance" }}
            >
              {product.headline}
            </h1>

            <p className="mt-3 text-[15px] leading-relaxed text-[#6E5650] sm:text-base">{product.subtitle}</p>

            {/* Box transparente de suspensão de venda */}
            <div className="mt-5 rounded-2xl border border-[#E3CFC5] bg-white p-5">
              <p className="text-xs font-extrabold uppercase tracking-[0.06em] text-[#C21A35]">
                Vendas temporariamente suspensas · Pré-lançamento
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#523E39]">
                Por transparência e segurança alimentar, este produto não está aberto para compra enquanto confirmamos com o fornecedor a rotulagem definitiva: <strong className="font-semibold text-[#3A1D18]">ingredientes, tabela nutricional, alergênicos, peso líquido, validade e preço final</strong>.
              </p>

              {waitlistSaved ? (
                <div className="mt-4 rounded-xl border border-[#CBE4D6] bg-[#F2FAF5] p-4 text-sm text-[#1E7A4C]" role="status">
                  <strong className="block font-bold">Interesse registrado!</strong>
                  <span className="mt-1 block text-xs text-[#2A5A3E]">
                    Assim que a ficha técnica oficial do {product.name} for aprovada e as vendas abrirem, avisaremos você.
                  </span>
                </div>
              ) : (
                <form onSubmit={handleWaitlistSubmit} className="mt-4 space-y-2.5">
                  <label htmlFor="waitlist-email" className="block text-xs font-bold text-[#3A1D18]">
                    Avise-me por e-mail quando {product.name} estiver disponível
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      id="waitlist-email"
                      type="email"
                      required
                      value={waitlistEmail}
                      onChange={(e) => setWaitlistEmail(e.target.value)}
                      placeholder="seu@email.com.br"
                      className="h-12 flex-1 rounded-full border border-[#DFC9BE] bg-[#FFF8F1] px-4 text-sm text-[#3A1D18] outline-none transition-colors focus:border-[#C21A35] focus:bg-white"
                    />
                    <button
                      type="submit"
                      className="inline-flex h-12 shrink-0 items-center justify-center rounded-full bg-[#C21A35] px-6 text-sm font-extrabold text-white transition-colors hover:bg-[#A1152B]"
                    >
                      Avise-me no lançamento
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div className="mt-4 flex flex-col gap-2.5">
              <Link
                to="/quizz/$slug"
                params={{ slug: product.slug }}
                className="inline-flex h-11 w-full items-center justify-center rounded-full border border-[#DFC9BE] bg-white px-6 text-sm font-bold text-[#3A1D18] transition-colors hover:border-[#C21A35] hover:text-[#C21A35]"
              >
                Explorar diagnóstico de pré-lançamento deste sabor
              </Link>
              <a
                href="/#comprar"
                className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[#3A1D18] px-6 text-sm font-bold text-white transition-colors hover:bg-[#C21A35]"
              >
                Comprar linha de Morango disponível hoje (7 sabores)
              </a>
            </div>

            {/* Compromissos reais da loja */}
            <ul className="mt-5 space-y-2.5 border-t border-[#EFDFD6] pt-5 text-sm text-[#3A1D18]">
              <li className="flex items-start gap-2.5">
                <svg className="mt-0.5 size-5 shrink-0 text-[#C21A35]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" />
                </svg>
                <span>Pedidos ativos despachados de {DISPATCH_ORIGIN} em até 24 h úteis após aprovação</span>
              </li>
              <li className="flex items-start gap-2.5">
                <svg className="mt-0.5 size-5 shrink-0 text-[#C21A35]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M2 6h11v10H2zM13 9h4l4 4v3h-8z" />
                  <circle cx="6" cy="17.5" r="1.8" />
                  <circle cx="17" cy="17.5" r="1.8" />
                </svg>
                <span>Correios Grátis para todo o Brasil em qualquer pedido (SEDEX e Expresso opcionais)</span>
              </li>
              <li className="flex items-start gap-2.5">
                <svg className="mt-0.5 size-5 shrink-0 text-[#C21A35]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3l7 4v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V7l7-4z" />
                  <path d="M9 12l2 2 4-4" />
                </svg>
                <span>Direito de arrependimento garantido em 7 dias corridos (art. 49 do CDC)</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Seção transparente: produto em pré-lançamento ainda não tem avaliações */}
      <section id="transparencia-produto" className="border-t border-[#EFDFD6] bg-white py-14 md:py-16" aria-labelledby="titulo-transparencia-produto">
        <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold tracking-[0.08em] text-[#C21A35]">Transparência Crocá</p>
            <h2
              id="titulo-transparencia-produto"
              className="mt-2 text-2xl font-extrabold leading-tight tracking-[-0.02em] text-[#3A1D18] sm:text-4xl"
              style={{ textWrap: "balance" }}
            >
              Sem avaliações ainda — e{" "}
              <em className="font-['Lora',Georgia,serif] font-semibold italic text-[#C21A35]">nenhuma avaliação reaproveitada</em>.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#6E5650] sm:text-base">
              Exibimos opiniões de clientes apenas para o produto efetivamente comprado e avaliado. Como o {product.name} está em pré-lançamento, as avaliações aparecerão aqui somente após a entrega dos primeiros pedidos reais deste sabor.
            </p>
          </div>

          <div className="mt-9 grid gap-5 md:grid-cols-3">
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
        </div>
      </section>

      {/* Seção "Conheça o produto" */}
      <section className="border-t border-[#EFDFD6] bg-[#FFF8F1] py-14 md:py-16" aria-labelledby="titulo-conheca">
        <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
          <div className="grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
            <div>
              <p className="text-xs font-bold tracking-[0.08em] text-[#C21A35]">Conheça o produto</p>
              <h2 id="titulo-conheca" className="mt-2 text-2xl font-extrabold tracking-[-0.02em] text-[#3A1D18] sm:text-3xl">
                {product.name} —{" "}
                <em className="font-['Lora',Georgia,serif] font-semibold italic text-[#C21A35]">
                  {product.shortDescription.replace(/\.$/, "")}
                </em>
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#523E39]">{product.fullDescription}</p>

              {product.preparationNote && (
                <div className="mt-5 rounded-2xl border border-[#EFDFD6] bg-white p-4 text-sm leading-relaxed text-[#523E39]">
                  <strong className="font-bold text-[#3A1D18]">Nota técnica transparente: </strong>
                  {product.preparationNote}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#EFDFD6] bg-white p-6">
              <h3 className="text-sm font-extrabold tracking-wide text-[#3A1D18]">Destaques desta combinação</h3>
              <ul className="mt-4 space-y-3">
                {product.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm leading-relaxed text-[#3A1D18]">
                    <span
                      className="mt-1.5 inline-block size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: product.accentHex }}
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Seção "A experiência" */}
      <section id="experiencia" className="bg-[#FDEEF0] py-14 md:py-16" aria-labelledby="titulo-experiencia">
        <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold tracking-[0.08em] text-[#C21A35]">A experiência</p>
            <h2
              id="titulo-experiencia"
              className="mt-2 text-2xl font-extrabold leading-tight tracking-[-0.02em] text-[#3A1D18] sm:text-4xl"
              style={{ textWrap: "balance" }}
            >
              {product.experienceTitle}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#523E39] sm:text-base">
              {product.experienceText}
            </p>
          </div>

          <div className="mt-9 grid gap-5 md:grid-cols-3">
            {product.experienceCards.map((card) => (
              <article
                key={card.num}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#EFDFD6] bg-white shadow-[0_6px_20px_rgb(58_29_24_/_0.04)]"
              >
                <div className="aspect-square w-full overflow-hidden bg-[#FFF8F1]">
                  <ProductImage
                    src={card.image}
                    alt={card.alt}
                    fallbackTitle={product.name}
                    width={640}
                    height={640}
                    className="size-full object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <span className="text-xs font-extrabold tracking-wider text-[#C21A35] tabular-nums">{card.num}</span>
                  <h3 className="mt-1.5 text-lg font-extrabold leading-snug text-[#3A1D18]">{card.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#6E5650]">{card.description}</p>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-8 text-center">
            <a
              href="#avisar-lancamento"
              className="inline-flex h-12 items-center justify-center rounded-full bg-[#3A1D18] px-7 text-sm font-bold text-white transition-colors hover:bg-[#C21A35]"
            >
              Quero ser avisado no lançamento
            </a>
          </div>
        </div>
      </section>

      {/* Seção interativa "Como é feito" */}
      <section id="como-e-feito" className="bg-[#3A1D18] py-14 text-[#FFF8F1] md:py-20" aria-labelledby="titulo-processo">
        <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
          <div className="grid items-center gap-8 lg:grid-cols-[1.02fr_1fr] lg:gap-12">
            <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#2A130F] shadow-[0_18px_40px_rgb(0_0_0_/_0.28)]">
              {currentProcessStep && (
                <>
                  <div className="aspect-square w-full overflow-hidden">
                    <ProductImage
                      src={currentProcessStep.image}
                      alt={currentProcessStep.imageAlt}
                      fallbackTitle={product.name}
                      width={800}
                      height={800}
                      className="size-full object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-[#2A130F]/95 px-5 py-3.5 text-xs sm:text-sm">
                    <span className="font-bold text-[#FDEEF0]">{currentProcessStep.badgeLabel}</span>
                    <span className="shrink-0 font-extrabold tabular-nums text-[#FFF8F1]/70">
                      0{currentProcessStep.step} / 0{product.howItIsMade.steps.length}
                    </span>
                  </div>
                </>
              )}
            </div>

            <div>
              <p className="text-xs font-bold tracking-[0.08em] text-[#F4A6B1]">Como é feito</p>
              <h2
                id="titulo-processo"
                className="mt-2 text-2xl font-extrabold leading-tight tracking-[-0.02em] text-[#FFF8F1] sm:text-4xl"
                style={{ textWrap: "balance" }}
              >
                {product.howItIsMade.titleStart}{" "}
                <em className="font-['Lora',Georgia,serif] font-semibold italic text-[#FDEEF0]">
                  {product.howItIsMade.titleItalic}
                </em>
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#FFF8F1]/80 sm:text-base">
                {product.howItIsMade.lead}
              </p>

              <ol className="mt-6 space-y-2.5" role="list">
                {product.howItIsMade.steps.map((item, idx) => {
                  const isActive = idx === activeStep;
                  return (
                    <li key={item.step}>
                      <button
                        type="button"
                        onClick={() => setActiveStep(idx)}
                        aria-pressed={isActive}
                        className={`flex w-full items-start gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                          isActive
                            ? "border-[#F4A6B1]/60 bg-white/12 text-[#FFF8F1] shadow-sm"
                            : "border-white/10 bg-white/[0.03] text-[#FFF8F1]/80 hover:border-white/25 hover:bg-white/[0.07]"
                        }`}
                      >
                        <span
                          className={`mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold tabular-nums ${
                            isActive ? "bg-[#C21A35] text-white" : "bg-white/12 text-[#FDEEF0]"
                          }`}
                        >
                          {item.step}
                        </span>
                        <span className="block">
                          <strong className="block text-sm font-extrabold text-[#FFF8F1] sm:text-[15px]">
                            {item.title}
                          </strong>
                          <span className="mt-1 block text-xs leading-relaxed text-[#FFF8F1]/75 sm:text-[13px]">
                            {item.description}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* Características e Ficha Técnica transparente */}
      <section className="bg-white py-14 md:py-16" aria-labelledby="titulo-caracteristicas">
        <div className="mx-auto max-w-[920px] px-4 sm:px-6">
          <div className="text-center">
            <p className="text-xs font-bold tracking-[0.08em] text-[#C21A35]">Ficha técnica em validação</p>
            <h2 id="titulo-caracteristicas" className="mt-2 text-2xl font-extrabold tracking-[-0.02em] text-[#3A1D18] sm:text-3xl">
              Características do produto
            </h2>
            <p className="mx-auto mt-2.5 max-w-xl text-sm text-[#6E5650]">
              Não comercializamos alimentos sem rotulagem completa. Todos os campos abaixo serão publicados na íntegra antes da abertura das vendas.
            </p>
          </div>

          <dl className="mt-8 divide-y divide-[#EFDFD6] rounded-2xl border border-[#EFDFD6] bg-[#FFF8F1]">
            {specRows.map((row) => (
              <div key={row.label} className="grid gap-1 px-5 py-4 sm:grid-cols-[220px_1fr] sm:gap-6">
                <dt className="text-sm font-bold text-[#3A1D18]">{row.label}</dt>
                <dd className={`text-sm leading-relaxed ${row.pending ? "italic text-[#7D6660]" : "text-[#523E39]"}`}>
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Como aproveitar */}
      <section className="bg-[#FDEEF0] py-14 md:py-16" aria-labelledby="titulo-momentos">
        <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
          <div className="text-center">
            <p className="text-xs font-bold tracking-[0.08em] text-[#C21A35]">Como aproveitar</p>
            <h2 id="titulo-momentos" className="mt-2 text-2xl font-extrabold tracking-[-0.02em] text-[#3A1D18] sm:text-3xl">
              Onde o {product.name}{" "}
              <em className="font-['Lora',Georgia,serif] font-semibold italic text-[#C21A35]">combina</em>.
            </h2>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {product.consumptionMoments.map((moment, idx) => (
              <div key={moment.title} className="rounded-2xl border border-[#EFDFD6] bg-white p-5">
                <p className="text-xs font-bold text-[#C21A35] tabular-nums">0{idx + 1}</p>
                <h3 className="mt-2 text-base font-extrabold text-[#3A1D18]">{moment.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#6E5650]">{moment.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Perguntas frequentes específicas */}
      <section className="py-14 md:py-16" aria-labelledby="titulo-faq-produto">
        <div className="mx-auto max-w-[820px] px-4 sm:px-6">
          <div className="text-center">
            <p className="text-xs font-bold tracking-[0.08em] text-[#C21A35]">Dúvidas</p>
            <h2 id="titulo-faq-produto" className="mt-2 text-2xl font-extrabold tracking-[-0.02em] text-[#3A1D18] sm:text-3xl">
              Perguntas frequentes sobre {product.name}
            </h2>
          </div>

          <div className="mt-8 space-y-3">
            {product.faqs.map((faq) => (
              <details
                key={faq.question}
                className="group rounded-2xl border border-[#EFDFD6] bg-white px-5 py-4 open:shadow-xs"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-bold text-[#3A1D18] marker:content-none">
                  <span>{faq.question}</span>
                  <span
                    className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-[#FFF8F1] text-[#C21A35] transition-transform group-open:rotate-45"
                    aria-hidden="true"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-3 border-t border-[#F3E6DE] pt-3 text-sm leading-relaxed text-[#6E5650]">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Produtos relacionados */}
      <section className="border-t border-[#EFDFD6] bg-white py-14 md:py-16" aria-labelledby="titulo-relacionados">
        <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold tracking-[0.08em] text-[#C21A35]">Continue explorando</p>
              <h2 id="titulo-relacionados" className="mt-1 text-2xl font-extrabold tracking-[-0.02em] text-[#3A1D18] sm:text-3xl">
                Outros produtos em pré-lançamento
              </h2>
            </div>
            <Link
              to="/produtos"
              className="text-sm font-bold text-[#C21A35] transition-colors hover:text-[#3A1D18]"
            >
              Ver todo o catálogo →
            </Link>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((rel) => (
              <article
                key={rel.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#EFDFD6] bg-[#FFF8F1] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <Link
                  to="/produto/$slug"
                  params={{ slug: rel.slug }}
                  className="block aspect-square w-full border-b border-[#EFDFD6] bg-white p-4"
                >
                  <ProductImage
                    src={rel.mainImage}
                    alt={rel.gallery[0]?.alt || rel.name}
                    fallbackTitle={rel.name}
                    width={420}
                    height={420}
                    className="size-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </Link>
                <div className="flex flex-1 flex-col p-4">
                  <p className="text-xs text-[#7D6660]">{rel.category}</p>
                  <h3 className="mt-1 text-base font-extrabold text-[#3A1D18]">
                    <Link to="/produto/$slug" params={{ slug: rel.slug }} className="hover:text-[#C21A35]">
                      {rel.name}
                    </Link>
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#6E5650]">{rel.shortDescription}</p>
                  <div className="mt-auto flex items-baseline justify-between pt-3">
                    <span className="text-xs font-bold text-[#C21A35]">Pré-lançamento</span>
                    <Link
                      to="/produto/$slug"
                      params={{ slug: rel.slug }}
                      className="text-xs font-bold text-[#3A1D18] hover:text-[#C21A35]"
                    >
                      Conhecer →
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Link natural para a linha original de Morango disponível hoje */}
          <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#EFDFD6] bg-[#FFF8F1] p-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold text-[#1E7A4C]">Disponível para compra hoje · 7 sabores oficiais</p>
              <p className="mt-0.5 text-base font-extrabold text-[#3A1D18]">{STRAWBERRY_CLASSIC.name}</p>
              <p className="text-sm text-[#6E5650]">{STRAWBERRY_CLASSIC.shortDescription}</p>
            </div>
            <a
              href="/#comprar"
              className="inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-[#3A1D18] px-5 text-sm font-bold text-white transition-colors hover:bg-[#C21A35]"
            >
              Ver os 7 sabores de Morango
            </a>
          </div>
        </div>
      </section>

      {/* Chamada final de pré-lançamento */}
      <section className="bg-[#3A1D18] py-14 text-center text-[#FFF8F1] md:py-16">
        <div className="mx-auto max-w-2xl px-4 sm:px-6">
          <h2 className="text-2xl font-extrabold leading-tight sm:text-4xl" style={{ textWrap: "balance" }}>
            Quer saber assim que o{" "}
            <em className="font-['Lora',Georgia,serif] italic text-[#FDEEF0]">{product.name}</em> abrir vendas?
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#FFF8F1]/80 sm:text-base">
            Cadastre seu e-mail para receber o aviso assim que a rotulagem oficial for concluída — ou experimente hoje mesmo os 7 sabores de Morango Crocá.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <a
              href="#avisar-lancamento"
              className="inline-flex h-12 items-center justify-center rounded-full bg-[#C21A35] px-7 text-sm font-extrabold tracking-[0.02em] text-white transition-colors hover:bg-[#D92341]"
            >
              Avise-me no lançamento
            </a>
            <a
              href="/#comprar"
              className="inline-flex h-12 items-center justify-center rounded-full border border-white/25 px-6 text-sm font-bold text-[#FFF8F1] transition-colors hover:bg-white/10"
            >
              Comprar Morango Crocá hoje
            </a>
          </div>
        </div>
      </section>

      {/* Barra fixa mobile compacta (<= 64px) */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-[#EFDFD6] bg-[#FFF8F1]/95 px-4 py-2.5 backdrop-blur-md md:hidden">
        <div className="min-w-0">
          <p className="truncate text-xs font-extrabold text-[#3A1D18]">{product.name}</p>
          <p className="text-xs font-semibold text-[#6E5650]">Pré-lançamento · Em breve</p>
        </div>
        <a
          href="#avisar-lancamento"
          className="inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-[#3A1D18] px-5 text-xs font-extrabold text-white"
        >
          Avise-me
        </a>
      </div>
    </StoreChrome>
  );
}
