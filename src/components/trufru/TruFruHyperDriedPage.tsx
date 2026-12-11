import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  CreditCard,
  Eye,
  Leaf,
  Menu,
  Package,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Snowflake,
  Star,
  Sun,
  Truck,
  X,
} from "lucide-react";
import {
  CATEGORY_FILTERS,
  COATING_FILTERS,
  HERO_FEATURED_IDS,
  HYPER_DRIED_SCIENCE_STEPS,
  SOCIAL_PROOF_POSTS,
  STOREFRONT_BUNDLES,
  STOREFRONT_PRODUCTS,
  type CategoryFilter,
  type CoatingFilter,
  type StorefrontProduct,
} from "@/lib/trufru-hyper-dried";
import { COMPANY_INFO } from "@/lib/company";
import {
  addItem,
  formatBRL,
  loadCart,
  saveCart,
  setQty,
  summarize,
  type CartState,
} from "@/lib/cart";
import { ProductDetailDrawer } from "@/components/trufru/ProductDetailDrawer";
import { EcommerceCartDrawer } from "@/components/trufru/EcommerceCartDrawer";

export function TruFruHyperDriedPage() {
  // Real Crocá e-commerce cart state synced with localStorage ("ps-cart-v1") & /checkout
  const [cart, setCart] = useState<CartState>({
    items: [],
    coupon: "",
    cep: "",
    pix: null,
    recovery: null,
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

  useEffect(() => {
    setCart(loadCart());
  }, []);

  const cartSummary = useMemo(
    () =>
      summarize(cart.items, {
        coupon: cart.coupon,
        cep: cart.cep,
        method: "pix",
        shippingMethod: "correios-gratis",
      }),
    [cart.items, cart.coupon, cart.cep],
  );

  function handleAddToCart(kitId: string, qty = 1, openDrawer = true) {
    setCart((prev) => {
      const next: CartState = {
        ...prev,
        items: addItem(prev.items, kitId, qty),
      };
      saveCart(next);
      return next;
    });
    setRecentlyAddedId(kitId);
    window.setTimeout(() => {
      setRecentlyAddedId((curr) => (curr === kitId ? null : curr));
    }, 1600);
    if (openDrawer) {
      setCartOpen(true);
    }
  }

  function handleUpdateCartQty(kitId: string, qty: number) {
    setCart((prev) => {
      const next: CartState = {
        ...prev,
        items: setQty(prev.items, kitId, qty),
      };
      saveCart(next);
      return next;
    });
  }

  // Mobile nav
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Hero interactive flavor spotlight
  const heroFlavors = useMemo(
    () =>
      HERO_FEATURED_IDS.map((id) =>
        STOREFRONT_PRODUCTS.find((p) => p.id === id),
      ).filter((p): p is StorefrontProduct => Boolean(p)),
    [],
  );
  const [activeHeroId, setActiveHeroId] = useState<string>(HERO_FEATURED_IDS[0]);
  const activeHero = useMemo(
    () => heroFlavors.find((f) => f.id === activeHeroId) ?? heroFlavors[0]!,
    [heroFlavors, activeHeroId],
  );
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  // Science interactive step
  const [activeStepIndex, setActiveStepIndex] = useState(0);

  // E-commerce smart catalog filters
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("Todos");
  const [coatingFilter, setCoatingFilter] = useState<CoatingFilter>("Todas");

  const filteredProducts = useMemo(() => {
    return STOREFRONT_PRODUCTS.filter((item) => {
      if (categoryFilter !== "Todos" && item.category !== categoryFilter) {
        return false;
      }
      if (coatingFilter !== "Todas" && item.coating !== coatingFilter) {
        return false;
      }
      return true;
    });
  }, [categoryFilter, coatingFilter]);

  const hasActiveFilters =
    categoryFilter !== "Todos" || coatingFilter !== "Todas";

  // Product quick-view drawer
  const [drawerProduct, setDrawerProduct] = useState<StorefrontProduct | null>(
    null,
  );

  // Sensory comparator interactive toggle
  const [selectedMoment, setSelectedMoment] = useState<"rotina" | "sobremesa">(
    "rotina",
  );

  function scrollToSection(id: string) {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function resetAllFilters() {
    setCategoryFilter("Todos");
    setCoatingFilter("Todas");
  }

  const heroReadableAccent =
    activeHero.accentHex === "#C99A00" ? "#947000" : activeHero.accentHex;

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#2B1810] selection:bg-[#D92B4B]/15 selection:text-[#2B1810]">
      {/* BARRA E-COMMERCE DE BENEFÍCIO OFICIAL */}
      <div className="w-full bg-[#2B1810] px-4 py-2 text-center text-[12px] font-medium text-[#FAF7F2]">
        <p className="mx-auto max-w-[1280px] leading-snug">
          Correios Grátis para todo o Brasil · Despacho em até 24h úteis de São Paulo – SP · Mesmo preço no Pix ou em até 5x sem juros
        </p>
      </div>

      {/* 1. NAVEGAÇÃO FLUTUANTE E-COMMERCE (GLASSMORPHISM · 3 ZONES CONTRACT) */}
      <div className="sticky top-2.5 z-40 px-4 sm:px-6 pt-2.5">
        <header className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-8 rounded-2xl border border-[#2B1810]/10 bg-white/85 px-5 shadow-[0_8px_28px_-12px_rgba(43,24,16,0.12)] backdrop-blur-md">
          {/* Zone 1: Brand wordmark */}
          <Link
            to="/"
            className="inline-flex items-center whitespace-nowrap shrink-0"
            aria-label="Crocá — Loja Oficial"
          >
            <img
              src="/croca/logo.svg"
              alt="Crocá"
              className="h-7 w-auto"
              referrerPolicy="no-referrer"
            />
          </Link>

          {/* Zone 2: 4 clean single-line store links */}
          <nav
            aria-label="Navegação da loja Crocá"
            className="hidden md:flex items-center gap-7 text-[14px] font-medium text-[#5A453D]"
          >
            <a
              href="#sabores"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection("sabores");
              }}
              aria-current="page"
              className="relative font-semibold text-[#2B1810] whitespace-nowrap shrink-0 after:absolute after:right-0 after:-bottom-1 after:left-0 after:h-[2px] after:rounded-full after:bg-[#D92B4B]"
            >
              Sabores
            </a>
            <a
              href="#kits"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection("kits");
              }}
              className="transition-colors hover:text-[#2B1810] whitespace-nowrap shrink-0"
            >
              Kits OFF
            </a>
            <a
              href="#ciencia"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection("ciencia");
              }}
              className="transition-colors hover:text-[#2B1810] whitespace-nowrap shrink-0"
            >
              Processo
            </a>
            <Link
              to="/rastreio"
              className="transition-colors hover:text-[#2B1810] whitespace-nowrap shrink-0"
            >
              Rastreio
            </Link>
          </nav>

          {/* Zone 3: 1 Primary E-Commerce Action (Sacola com contador ao vivo) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#2B1810] px-4 text-[13px] font-semibold text-white transition-all duration-150 hover:bg-[#432519] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
            >
              <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Sacola</span>
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-[#D92B4B] px-1.5 text-[11px] font-bold text-white">
                {cartSummary.count}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Fechar menu" : "Abrir menu"}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#2B1810]/12 bg-white text-[#2B1810] md:hidden cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </header>

        {/* Mobile menu dropdown */}
        {mobileMenuOpen && (
          <nav
            aria-label="Menu mobile"
            className="mx-auto mt-2 flex max-w-[1280px] flex-col gap-1 rounded-2xl border border-[#2B1810]/10 bg-white/95 p-3 shadow-lg backdrop-blur-md md:hidden"
          >
            {[
              { label: "7 Sabores (250 g)", id: "sabores" },
              { label: "Kits com até 20% OFF", id: "kits" },
              { label: "Como é Feito (Liofilização)", id: "ciencia" },
              { label: "Comparativo Sensorial", id: "comparador" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="flex min-h-[44px] items-center justify-between rounded-xl px-4 text-left text-[14px] font-semibold text-[#2B1810] hover:bg-[#FAF7F2] cursor-pointer"
              >
                <span>{item.label}</span>
                <ArrowRight className="h-4 w-4 opacity-50" aria-hidden="true" />
              </button>
            ))}
            <Link
              to="/rastreio"
              className="flex min-h-[44px] items-center justify-between rounded-xl px-4 text-[14px] font-semibold text-[#2B1810] hover:bg-[#FAF7F2]"
            >
              <span>Rastrear pedido</span>
              <ArrowRight className="h-4 w-4 opacity-50" aria-hidden="true" />
            </Link>
          </nav>
        )}
      </div>

      <main id="top">
        {/* 2. HERO E-COMMERCE "CRUNCH MEETS MELT" (SPLIT-SCREEN COM COMPRA DIRETA) */}
        <section className="mx-auto max-w-[1280px] px-4 pt-8 pb-14 sm:px-6 lg:pt-12 lg:pb-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch lg:gap-12">
            {/* Esquerda: Proposta de Valor + Preço Oficial + CTAs */}
            <div className="flex flex-col justify-center lg:col-span-6">
              <p
                className="text-[13px] font-semibold tracking-[0.04em] transition-colors duration-300"
                style={{ color: heroReadableAccent }}
              >
                Loja Oficial Crocá · Morango Inteiro Liofilizado · 250 g
              </p>

              <h1
                className="mt-3.5 font-display text-[38px] leading-[1.04] font-bold tracking-[-0.03em] text-[#2B1810] sm:text-[52px] lg:text-[60px]"
                style={{ textWrap: "balance" }}
              >
                Crocância Pura. Chocolate Irresistível.
              </h1>

              <p className="mt-4 max-w-[52ch] text-[16px] leading-[1.65] text-[#57423A]">
                Morango inteiro liofilizado a frio coberto em{" "}
                <strong className="font-semibold text-[#2B1810]">7 sabores oficiais</strong>{" "}
                (incluindo 2 opções Zero Açúcar &amp; Veganas). Não precisa de geladeira e chega selado direto de São Paulo.
              </p>

              {/* Faixa de preço transparente de e-commerce */}
              <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-2xl border border-[#2B1810]/10 bg-white px-5 py-4 tabular-nums">
                <span className="text-[30px] font-extrabold leading-none text-[#2B1810]">
                  R$ 35,89
                </span>
                <span className="text-[14px] font-semibold text-[#57423A]">
                  pacote de 250 g · Pix ou 5x de R$ 7,18 sem juros
                </span>
              </div>

              {/* CTAs de conversão */}
              <div className="mt-6 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => scrollToSection("sabores")}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#D92B4B] px-7 py-3.5 text-[15px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(217,43,75,0.45)] transition-all duration-150 hover:bg-[#BE1F3D] active:scale-[0.98] whitespace-nowrap cursor-pointer"
                >
                  <span>Comprar Sabores</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection("kits")}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[#2B1810]/20 bg-white px-6 py-3.5 text-[15px] font-semibold text-[#2B1810] transition-colors duration-150 hover:border-[#2B1810] whitespace-nowrap cursor-pointer"
                >
                  <span>Kits com até 20% OFF</span>
                </button>
              </div>

              {/* Trust strip de e-commerce */}
              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#2B1810]/10 pt-5 text-[13px] font-medium text-[#5A453D]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#15803D]">
                  <Truck className="h-4 w-4" aria-hidden="true" />
                  Correios Grátis Brasil
                </span>
                <span aria-hidden="true" className="text-[#2B1810]/25">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <CreditCard className="h-4 w-4 text-[#2B1810]/70" aria-hidden="true" />
                  Pix ou 5x sem juros
                </span>
                <span aria-hidden="true" className="text-[#2B1810]/25">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                  Garantia 7 dias (CDC)
                </span>
              </div>
            </div>

            {/* Direita: Palco Interativo de Compra com 3 Sabores em Destaque */}
            <div className="lg:col-span-6">
              <div
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const nx = (e.clientX - rect.left) / rect.width - 0.5;
                  const ny = (e.clientY - rect.top) / rect.height - 0.5;
                  setParallax({ x: nx * 10, y: ny * 10 });
                }}
                onMouseLeave={() => setParallax({ x: 0, y: 0 })}
                className="relative flex h-full flex-col justify-between overflow-hidden rounded-[28px] border border-[#2B1810]/10 p-5 sm:p-7 transition-colors duration-500"
                style={{ backgroundColor: activeHero.softBgHex }}
              >
                {/* Rating & Quick View */}
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-2 rounded-xl border border-[#2B1810]/10 bg-white/90 px-3.5 py-2 text-[13px] font-bold text-[#2B1810] tabular-nums">
                    <Star
                      className="h-4 w-4 fill-[#F4C430] text-[#D99B00]"
                      aria-hidden="true"
                    />
                    <span>{activeHero.rating.toFixed(1)}</span>
                    <span className="font-normal text-[#624D45]">
                      ({activeHero.reviewCount} avaliações)
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDrawerProduct(activeHero)}
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold underline decoration-[#2B1810]/30 underline-offset-4 hover:decoration-[#2B1810] cursor-pointer"
                    style={{ color: heroReadableAccent }}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Ver tabela nutricional</span>
                  </button>
                </div>

                {/* Product photo + Macro split */}
                <div className="relative my-5 overflow-hidden rounded-2xl border border-[#2B1810]/8 bg-white shadow-[0_18px_40px_-20px_rgba(43,24,16,0.2)]">
                  <div
                    className="grid grid-cols-12 items-center transition-transform duration-300 ease-out"
                    style={{
                      transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0)`,
                    }}
                  >
                    <div className="col-span-6 aspect-square bg-[#FAF7F2] p-4">
                      <img
                        key={`${activeHero.id}-pack`}
                        src={activeHero.image}
                        alt={activeHero.imageAlt}
                        referrerPolicy="no-referrer"
                        loading="eager"
                        fetchPriority="high"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="col-span-6 aspect-square overflow-hidden">
                      <img
                        key={`${activeHero.id}-macro`}
                        src={activeHero.macroImage}
                        alt={`Corte interno ${activeHero.name}`}
                        referrerPolicy="no-referrer"
                        loading="eager"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>

                  {/* Direct Buy bar inside the showcase */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#2B1810]/8 bg-white px-4 py-3.5">
                    <div>
                      <p className="text-[14px] font-bold text-[#2B1810]">
                        {activeHero.name} · 250 g
                      </p>
                      <p className="text-[12px] font-semibold tabular-nums text-[#624D45]">
                        {formatBRL(activeHero.price)} · Correios Grátis
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddToCart(activeHero.id, 1, true)}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 py-2 text-[13px] font-bold transition-all hover:brightness-95 cursor-pointer whitespace-nowrap"
                      style={{
                        backgroundColor: activeHero.accentHex,
                        color: activeHero.accentTextOnFill,
                      }}
                    >
                      <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Adicionar</span>
                    </button>
                  </div>
                </div>

                {/* Seletor rápido de 3 sabores em destaque */}
                <div className="relative z-10">
                  <p className="mb-2 text-[12px] font-semibold text-[#5A453D]">
                    Trocar sabor em destaque:
                  </p>
                  <div
                    role="tablist"
                    aria-label="Sabores Crocá em destaque"
                    className="grid grid-cols-1 gap-2 sm:grid-cols-3"
                  >
                    {heroFlavors.map((flavor) => {
                      const isSelected = flavor.id === activeHero.id;
                      return (
                        <button
                          key={flavor.id}
                          role="tab"
                          type="button"
                          aria-selected={isSelected}
                          onClick={() => setActiveHeroId(flavor.id)}
                          className={`flex min-h-[46px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left text-[13px] font-semibold transition-all duration-150 cursor-pointer ${
                            isSelected
                              ? "border-[#2B1810] bg-[#2B1810] text-white"
                              : "border-[#2B1810]/12 bg-white/85 text-[#2B1810] hover:bg-white"
                          }`}
                        >
                          <span className="truncate">{flavor.shortTitle}</span>
                          <span
                            className="h-3 w-3 shrink-0 rounded-full border border-black/15"
                            style={{ backgroundColor: flavor.accentHex }}
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. VITRINE E-COMMERCE DOS 7 SABORES COM FILTROS INSTANTÂNEOS E COMPRA DIRETA */}
        <section
          id="sabores"
          className="scroll-mt-24 border-t border-[#2B1810]/10 bg-white py-16 lg:py-24"
        >
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-[13px] font-semibold text-[#D92B4B]">
                  Catálogo Oficial · Pacotes Selados de 250 g
                </p>
                <h2
                  className="mt-1.5 font-display text-[32px] leading-[1.1] font-bold tracking-[-0.02em] text-[#2B1810] sm:text-[42px]"
                  style={{ textWrap: "balance" }}
                >
                  Escolha seus sabores Crocá
                </h2>
              </div>

              <div className="flex items-center gap-4 text-[14px] text-[#5A453D]">
                <span className="tabular-nums font-semibold text-[#2B1810]">
                  {filteredProducts.length}{" "}
                  {filteredProducts.length === 1 ? "sabor" : "sabores"} · R$ 35,89 cada
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="inline-flex min-h-[38px] items-center gap-1.5 font-semibold text-[#D92B4B] hover:underline cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Limpar filtros
                  </button>
                )}
              </div>
            </div>

            {/* Filtros E-Commerce Instantâneos */}
            <div className="mt-8 space-y-4 rounded-2xl border border-[#2B1810]/10 bg-[#FAF7F2] p-4 sm:p-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                <span className="w-28 shrink-0 text-[12px] font-bold tracking-[0.04em] uppercase text-[#624D45]">
                  Perfil
                </span>
                <div
                  role="group"
                  aria-label="Filtrar por perfil de sabor"
                  className="flex flex-wrap gap-2"
                >
                  {CATEGORY_FILTERS.map((cat) => {
                    const active = categoryFilter === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setCategoryFilter(cat)}
                        className={`min-h-[40px] rounded-xl px-3.5 py-2 text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? "bg-[#2B1810] text-white"
                            : "bg-white text-[#2B1810] border border-[#2B1810]/10 hover:border-[#2B1810]/35"
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-2 border-t border-[#2B1810]/8 pt-4 sm:flex-row sm:items-center sm:gap-4">
                <span className="w-28 shrink-0 text-[12px] font-bold tracking-[0.04em] uppercase text-[#624D45]">
                  Cobertura
                </span>
                <div
                  role="group"
                  aria-label="Filtrar por cobertura"
                  className="flex flex-wrap gap-2"
                >
                  {COATING_FILTERS.map((coating) => {
                    const active = coatingFilter === coating;
                    return (
                      <button
                        key={coating}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setCoatingFilter(coating)}
                        className={`min-h-[40px] rounded-xl px-3.5 py-2 text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? "bg-[#D92B4B] text-white"
                            : "bg-white text-[#2B1810] border border-[#2B1810]/10 hover:border-[#2B1810]/35"
                        }`}
                      >
                        {coating}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Grid de Cards E-Commerce */}
            {filteredProducts.length === 0 ? (
              <div className="mt-10 rounded-2xl border border-[#2B1810]/10 bg-[#FAF7F2] p-10 text-center">
                <Package className="mx-auto h-8 w-8 text-[#624D45]" aria-hidden="true" />
                <h3 className="mt-3 font-display text-[22px] font-bold text-[#2B1810]">
                  Nenhum sabor encontrado para essa combinação
                </h3>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#2B1810] px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-[#432519] cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Ver todos os 7 sabores
                </button>
              </div>
            ) : (
              <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {filteredProducts.map((product) => (
                  <EcommerceProductCard
                    key={product.id}
                    product={product}
                    justAdded={recentlyAddedId === product.id}
                    onAddToCart={() => handleAddToCart(product.id, 1, true)}
                    onOpenDetails={() => setDrawerProduct(product)}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 4. KITS PROGRESSIVOS E-COMMERCE (ATÉ 20% OFF + COMPRA EM 1 CLIQUE) */}
        <section
          id="kits"
          className="scroll-mt-24 mx-auto max-w-[1280px] px-4 py-16 sm:px-6 lg:py-24"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[13px] font-semibold text-[#15803D]">
                Desconto Progressivo Automático · 5%, 10% e 20% OFF
              </p>
              <h2
                className="mt-1.5 font-display text-[32px] leading-[1.1] font-bold tracking-[-0.02em] text-[#2B1810] sm:text-[42px]"
                style={{ textWrap: "balance" }}
              >
                Kits Oficiais Crocá
              </h2>
            </div>
            <p className="text-[14px] font-semibold text-[#15803D]">
              Correios Grátis em todos os kits · Pix ou 5x sem juros
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            {STOREFRONT_BUNDLES.map((bundle) => {
              const justAdded = recentlyAddedId === bundle.id;
              return (
                <article
                  key={bundle.id}
                  className="flex flex-col justify-between overflow-hidden rounded-[24px] border border-[#2B1810]/12 bg-white p-5 sm:p-6 transition-all duration-200 hover:border-[#2B1810]/30 hover:shadow-[0_14px_32px_-20px_rgba(43,24,16,0.2)]"
                >
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                    <div className="h-32 w-full shrink-0 overflow-hidden rounded-2xl bg-[#FAF7F2] p-3 sm:h-36 sm:w-36">
                      <img
                        src={bundle.image}
                        alt={bundle.name}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="h-full w-full object-contain"
                      />
                    </div>

                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[12px] font-bold">
                        <span className="text-[#15803D]">{bundle.discountLabel}</span>
                        <span aria-hidden="true" className="text-[#2B1810]/25">·</span>
                        <span className="text-[#624D45] tabular-nums">
                          {bundle.weightTotal}
                        </span>
                        {bundle.badge && (
                          <>
                            <span aria-hidden="true" className="text-[#2B1810]/25">·</span>
                            <span className="text-[#D92B4B]">{bundle.badge}</span>
                          </>
                        )}
                      </div>

                      <h3 className="mt-1.5 font-display text-[23px] font-bold leading-snug text-[#2B1810]">
                        {bundle.name}
                      </h3>
                      <p className="mt-1 text-[13px] font-semibold text-[#57423A]">
                        {bundle.flavorsLabel}
                      </p>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-[#624D45]">
                        {bundle.description}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-[#2B1810]/10 pt-4">
                    <div className="tabular-nums">
                      <div className="flex items-baseline gap-2">
                        <span className="text-[26px] font-extrabold leading-none text-[#2B1810]">
                          {formatBRL(bundle.price)}
                        </span>
                        <span className="text-[13px] text-[#624D45] line-through">
                          {formatBRL(bundle.oldPrice)}
                        </span>
                      </div>
                      <p className="mt-1 text-[12px] font-semibold text-[#15803D]">
                        {formatBRL(bundle.unitPrice)}/pacote · 5x de{" "}
                        {formatBRL(bundle.price / 5)} sem juros
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAddToCart(bundle.id, 1, true)}
                      className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#D92B4B] px-5 py-2.5 text-[14px] font-bold text-white transition-colors hover:bg-[#BE1F3D] whitespace-nowrap cursor-pointer"
                    >
                      {justAdded ? (
                        <>
                          <Check className="h-4 w-4" aria-hidden="true" />
                          <span>Adicionado</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                          <span>Adicionar Kit</span>
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* 5. A CIÊNCIA DA LIOFILIZAÇÃO (3 ETAPAS INTERATIVAS) */}
        <section
          id="ciencia"
          className="scroll-mt-24 border-y border-[#2B1810]/10 bg-white py-16 lg:py-24"
        >
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-[640px]">
                <p className="text-[13px] font-semibold text-[#D92B4B]">
                  Processo Alimentar · Liofilização a Frio
                </p>
                <h2
                  className="mt-1.5 font-display text-[32px] leading-[1.1] font-bold tracking-[-0.02em] text-[#2B1810] sm:text-[42px]"
                  style={{ textWrap: "balance" }}
                >
                  Como o morango fica crocante sem perder a fruta real
                </h2>
              </div>
              <p className="max-w-[44ch] text-[15px] leading-relaxed text-[#57423A]">
                Três etapas que removem apenas a água da fruta em baixa pressão e mantêm o sabor, a cor vibrante e o estalo leve dentro do chocolate.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-3">
              {HYPER_DRIED_SCIENCE_STEPS.map((step, index) => {
                const isActive = activeStepIndex === index;
                return (
                  <button
                    key={step.number}
                    type="button"
                    onClick={() => setActiveStepIndex(index)}
                    onMouseEnter={() => setActiveStepIndex(index)}
                    className={`flex flex-col justify-between rounded-2xl border p-6 text-left transition-all duration-200 cursor-pointer ${
                      isActive
                        ? "border-[#2B1810] bg-[#FAF7F2] -translate-y-0.5 shadow-[0_14px_30px_-18px_rgba(43,24,16,0.2)]"
                        : "border-[#2B1810]/10 bg-[#FAF7F2]/45 hover:border-[#2B1810]/30 hover:bg-[#FAF7F2]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <span
                          className="font-display text-[32px] leading-none font-bold tabular-nums"
                          style={{ color: step.accentHex }}
                        >
                          {step.number}.
                        </span>
                        <span className="text-[12px] font-semibold text-[#624D45]">
                          {step.metric}
                        </span>
                      </div>

                      <h3 className="mt-5 font-display text-[22px] font-bold text-[#2B1810]">
                        {step.title}
                      </h3>
                      <p className="mt-1 text-[13px] font-semibold text-[#624D45]">
                        {step.subtitle}
                      </p>
                      <p className="mt-3 text-[15px] leading-relaxed text-[#57423A]">
                        {step.description}
                      </p>
                    </div>

                    <div className="mt-6 h-1 w-full overflow-hidden rounded-full bg-[#2B1810]/10">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: isActive ? "100%" : "28%",
                          backgroundColor: step.accentHex,
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* 4 Selos objetivos */}
            <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
              {[
                { icon: ShieldCheck, title: "0g Gordura Trans", sub: "Conforme rótulo" },
                { icon: Leaf, title: "2 Opções Zero & Veganas", sub: "Preto e Branco" },
                { icon: Sun, title: "Dispensa Geladeira", sub: "Vai na bolsa ou mesa" },
                { icon: Truck, title: "Correios Grátis", sub: "Despacho de SP em 24h" },
              ].map((badge) => {
                const Icon = badge.icon;
                return (
                  <div
                    key={badge.title}
                    className="flex items-center gap-3.5 rounded-2xl border border-[#2B1810]/10 bg-[#FAF7F2] px-4 py-4"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#2B1810]/8 bg-white text-[#2B1810]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[14px] font-bold leading-snug text-[#2B1810]">
                        {badge.title}
                      </p>
                      <p className="text-[12px] text-[#624D45]">{badge.sub}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6. COMPARADOR SENSORIAL: CROCÁ LIOFILIZADO VS. MORANGO FRESCO */}
        <section
          id="comparador"
          className="scroll-mt-24 mx-auto max-w-[1280px] px-4 py-16 sm:px-6 lg:py-24"
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-[600px]">
              <p className="text-[13px] font-semibold text-[#3A4F9A]">
                Por que liofilizado faz tanta diferença?
              </p>
              <h2
                className="mt-1.5 font-display text-[32px] leading-[1.1] font-bold tracking-[-0.02em] text-[#2B1810] sm:text-[42px]"
                style={{ textWrap: "balance" }}
              >
                Crocá Liofilizado vs. Morango Fresco
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Escolha o momento de consumo"
              className="inline-flex self-start rounded-xl border border-[#2B1810]/10 bg-white p-1"
            >
              <button
                role="tab"
                type="button"
                aria-selected={selectedMoment === "rotina"}
                onClick={() => setSelectedMoment("rotina")}
                className={`min-h-[40px] rounded-lg px-4 py-2 text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  selectedMoment === "rotina"
                    ? "bg-[#2B1810] text-white"
                    : "text-[#5A453D] hover:text-[#2B1810]"
                }`}
              >
                Rotina &amp; Viagem
              </button>
              <button
                role="tab"
                type="button"
                aria-selected={selectedMoment === "sobremesa"}
                onClick={() => setSelectedMoment("sobremesa")}
                className={`min-h-[40px] rounded-lg px-4 py-2 text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  selectedMoment === "sobremesa"
                    ? "bg-[#3A4F9A] text-white"
                    : "text-[#5A453D] hover:text-[#2B1810]"
                }`}
              >
                Consumo Imediato
              </button>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <article
              className={`flex flex-col justify-between rounded-[24px] border p-6 sm:p-8 transition-all ${
                selectedMoment === "rotina"
                  ? "border-[#D92B4B] bg-white shadow-[0_14px_32px_-18px_rgba(217,43,75,0.2)]"
                  : "border-[#2B1810]/12 bg-white/80"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[13px] font-bold text-[#D92B4B]">
                    <Sun className="h-4 w-4" aria-hidden="true" />
                    Crocá Liofilizado · 250 g
                  </span>
                  {selectedMoment === "rotina" && (
                    <span className="text-[12px] font-bold text-[#15803D]">
                      Recomendado
                    </span>
                  )}
                </div>

                <h3 className="mt-3 font-display text-[26px] font-bold text-[#2B1810]">
                  Estalo aerado, zero geladeira
                </h3>
                <dl className="mt-5 divide-y divide-[#2B1810]/10 text-[14px]">
                  {[
                    ["Textura", "Ultra-crocante por dentro, chocolate cremoso por fora"],
                    ["Conservação", "Temperatura ambiente no pacote selado de 250 g"],
                    ["Praticidade", "Vai na bolsa, trabalho, viagem e presentes"],
                    ["Envio", "Correios Grátis para todo o Brasil direto de SP"],
                  ].map(([k, v]) => (
                    <div key={k} className="flex flex-col gap-0.5 py-3 sm:flex-row sm:justify-between sm:gap-4">
                      <dt className="font-semibold text-[#624D45]">{k}</dt>
                      <dd className="font-semibold text-[#2B1810] sm:text-right">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <button
                type="button"
                onClick={() => scrollToSection("sabores")}
                className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#D92B4B] px-5 py-3 text-[14px] font-bold text-white hover:bg-[#BE1F3D] cursor-pointer"
              >
                <span>Escolher meu pacote · R$ 35,89</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </article>

            <article
              className={`flex flex-col justify-between rounded-[24px] border p-6 sm:p-8 transition-all ${
                selectedMoment === "sobremesa"
                  ? "border-[#3A4F9A] bg-[#F1F4FB]"
                  : "border-[#2B1810]/12 bg-white/60"
              }`}
            >
              <div>
                <span className="inline-flex items-center gap-2 text-[13px] font-bold text-[#3A4F9A]">
                  <Snowflake className="h-4 w-4" aria-hidden="true" />
                  Morango Fresco Banhado Tradicional
                </span>
                <h3 className="mt-3 font-display text-[26px] font-bold text-[#2B1810]">
                  Perecível e dependente de geladeira
                </h3>
                <dl className="mt-5 divide-y divide-[#2B1810]/10 text-[14px]">
                  {[
                    ["Textura", "Úmida e macia, solta água rapidamente"],
                    ["Conservação", "Exige refrigeração constante e vence em horas"],
                    ["Praticidade", "Amassa fácil fora de casa e precisa consumir no dia"],
                    ["Envio", "Não pode ser enviado pelos Correios para todo o país"],
                  ].map(([k, v]) => (
                    <div key={k} className="flex flex-col gap-0.5 py-3 sm:flex-row sm:justify-between sm:gap-4">
                      <dt className="font-semibold text-[#624D45]">{k}</dt>
                      <dd className="font-medium text-[#57423A] sm:text-right">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <p className="mt-6 text-[13px] text-[#57423A]">
                Por isso a liofilização da Crocá entrega o contraste do morango inteiro com praticidade real para o seu dia.
              </p>
            </article>
          </div>
        </section>

        {/* 7. MURAL DE PROVA SOCIAL (MASONRY ASSIMÉTRICO) */}
        <section className="border-t border-[#2B1810]/10 bg-white py-16 lg:py-24">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[13px] font-semibold text-[#D92B4B]">
                  Avaliações de Clientes Crocá
                </p>
                <h2
                  className="mt-1.5 font-display text-[32px] leading-[1.1] font-bold tracking-[-0.02em] text-[#2B1810] sm:text-[42px]"
                  style={{ textWrap: "balance" }}
                >
                  Quem prova o primeiro estalo volta para os kits
                </h2>
              </div>
              <p className="text-[14px] font-medium text-[#5A453D] tabular-nums">
                Média de <strong className="text-[#2B1810]">4.9 ★</strong> nos 7 sabores oficiais
              </p>
            </div>

            <div className="mt-10 columns-1 gap-5 space-y-5 md:columns-2 lg:columns-3">
              {SOCIAL_PROOF_POSTS.map((post) => (
                <article
                  key={post.id}
                  className="break-inside-avoid rounded-2xl border border-[#2B1810]/10 bg-[#FAF7F2] p-6"
                >
                  <div className="flex items-center justify-between text-[13px] tabular-nums">
                    <div className="inline-flex items-center gap-1 font-bold text-[#2B1810]">
                      <Star
                        className="h-3.5 w-3.5 fill-[#F4C430] text-[#D99B00]"
                        aria-hidden="true"
                      />
                      <span>{post.rating.toFixed(1)}</span>
                    </div>
                    <span className="text-[12px] text-[#624D45]">{post.context}</span>
                  </div>

                  <blockquote
                    className={`mt-4 font-display leading-[1.35] text-[#2B1810] ${
                      post.tall ? "text-[21px] italic" : "text-[18px]"
                    }`}
                  >
                    “{post.quote}”
                  </blockquote>

                  <div className="mt-5 flex flex-col gap-1 border-t border-[#2B1810]/8 pt-4">
                    <span className="text-[14px] font-bold text-[#2B1810]">
                      {post.author}
                    </span>
                    <span
                      className="text-[12px] font-semibold"
                      style={{ color: post.accentHex }}
                    >
                      Favorito: {post.favoriteFlavor}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* 8. RODAPÉ OFICIAL E-COMMERCE DA CROCÁ (DADOS LEGAIS COMPLETOS DE COMPANY_INFO) */}
      <footer className="border-t border-[#2B1810]/10 bg-[#2B1810] text-[#FAF7F2]">
        <div className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Identificação institucional oficial */}
            <div className="lg:col-span-5 space-y-3">
              <img
                src="/croca/logo-white.svg"
                alt="Crocá"
                className="h-7 w-auto"
                referrerPolicy="no-referrer"
              />
              <p className="text-[14px] leading-relaxed text-[#E6DBD4]">
                Morango inteiro liofilizado e crocante com cobertura de chocolate em 7 sabores (pacotes selados de 250 g), com despacho rastreável de São Paulo para todo o Brasil.
              </p>
              <div className="pt-2 space-y-1 text-[13px] text-[#E6DBD4]">
                <p className="font-bold text-white">
                  {COMPANY_INFO.legalName}
                </p>
                <p className="tabular-nums">{COMPANY_INFO.cnpjFormatted}</p>
                <p>{COMPANY_INFO.streetAddress}</p>
                <p className="text-[12px] text-[#C8B8AE]">
                  {COMPANY_INFO.distributionLabel} · {COMPANY_INFO.physicalStoreNote}
                </p>
              </div>
            </div>

            {/* Links da loja & Políticas */}
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7 text-[13px]">
              <div>
                <h3 className="font-bold text-white">Loja Crocá</h3>
                <ul className="mt-3 space-y-2.5 text-[#E6DBD4]">
                  <li>
                    <a
                      href="#sabores"
                      onClick={(e) => {
                        e.preventDefault();
                        scrollToSection("sabores");
                      }}
                      className="hover:text-white"
                    >
                      7 Sabores (250 g)
                    </a>
                  </li>
                  <li>
                    <a
                      href="#kits"
                      onClick={(e) => {
                        e.preventDefault();
                        scrollToSection("kits");
                      }}
                      className="hover:text-white"
                    >
                      Kits com Desconto
                    </a>
                  </li>
                  <li>
                    <Link to="/checkout" className="hover:text-white">
                      Finalizar Pedido
                    </Link>
                  </li>
                  <li>
                    <Link to="/rastreio" className="hover:text-white">
                      Rastrear Pedido
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="font-bold text-white">Institucional &amp; CDC</h3>
                <ul className="mt-3 space-y-2.5 text-[#E6DBD4]">
                  <li>
                    <Link to="/politica-de-privacidade" className="hover:text-white">
                      Política de Privacidade
                    </Link>
                  </li>
                  <li>
                    <Link to="/termos-e-condicoes" className="hover:text-white">
                      Termos e Condições
                    </Link>
                  </li>
                  <li>
                    <Link to="/garantia" className="hover:text-white">
                      Trocas e Garantia (7 dias)
                    </Link>
                  </li>
                  <li>
                    <Link to="/perguntas-frequentes" className="hover:text-white">
                      Perguntas Frequentes
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="col-span-2 sm:col-span-1">
                <h3 className="font-bold text-white">Atendimento Oficial</h3>
                <ul className="mt-3 space-y-2 text-[#E6DBD4]">
                  <li>
                    <a
                      href={`mailto:${COMPANY_INFO.supportEmail}`}
                      className="hover:text-white underline decoration-white/30 underline-offset-2"
                    >
                      {COMPANY_INFO.supportEmail}
                    </a>
                  </li>
                  <li>
                    <a
                      href={`mailto:${COMPANY_INFO.salesEmail}`}
                      className="hover:text-white underline decoration-white/30 underline-offset-2"
                    >
                      {COMPANY_INFO.salesEmail}
                    </a>
                  </li>
                  <li>
                    <a
                      href={`mailto:${COMPANY_INFO.privacyEmail}`}
                      className="hover:text-white"
                    >
                      DPO: {COMPANY_INFO.privacyEmail}
                    </a>
                  </li>
                  <li className="tabular-nums">
                    WhatsApp:{" "}
                    <a
                      href="https://wa.me/5511915787024"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-white hover:underline"
                    >
                      {COMPANY_INFO.salesPhone}
                    </a>
                  </li>
                  <li className="tabular-nums">
                    Fixo:{" "}
                    <a href={COMPANY_INFO.landlinePhoneHref} className="hover:text-white">
                      {COMPANY_INFO.landlinePhone}
                    </a>
                  </li>
                  <li className="text-[12px] text-[#C8B8AE]">
                    {COMPANY_INFO.supportHours}
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Pagamentos & Garantia Legal */}
          <div className="mt-10 flex flex-col gap-3 border-t border-white/15 pt-6 text-[12px] text-[#C8B8AE] sm:flex-row sm:items-center sm:justify-between">
            <p>
              Pagamento: Pix e cartões ({COMPANY_INFO.paymentBrands.join(", ")}) em até 5x sem juros ·{" "}
              {COMPANY_INFO.shippingRuleShort}.
            </p>
            <p className="tabular-nums">
              © {new Date().getFullYear()} {COMPANY_INFO.brandName} · {COMPANY_INFO.cnpjFormatted}
            </p>
          </div>
        </div>
      </footer>

      {/* DRAWER DE DETALHES DO PRODUTO */}
      <ProductDetailDrawer
        product={drawerProduct}
        onClose={() => setDrawerProduct(null)}
        onAddToCart={(id, qty) => handleAddToCart(id, qty, true)}
      />

      {/* DRAWER DA SACOLA E-COMMERCE */}
      <EcommerceCartDrawer
        open={cartOpen}
        summary={cartSummary}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
      />
    </div>
  );
}

function EcommerceProductCard({
  product,
  justAdded,
  onAddToCart,
  onOpenDetails,
}: {
  product: StorefrontProduct;
  justAdded: boolean;
  onAddToCart: () => void;
  onOpenDetails: () => void;
}) {
  const readableAccent =
    product.accentHex === "#C99A00" ? "#947000" : product.accentHex;

  return (
    <article className="group flex flex-col overflow-hidden rounded-[22px] border border-[#2B1810]/10 bg-[#FAF7F2] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2B1810]/25 hover:bg-white hover:shadow-[0_16px_34px_-20px_rgba(43,24,16,0.2)]">
      {/* Product image area with hover sensory cross-section reveal */}
      <div
        className="relative aspect-square w-full overflow-hidden p-4"
        style={{ backgroundColor: product.softBgHex }}
      >
        <img
          src={product.image}
          alt={product.imageAlt}
          referrerPolicy="no-referrer"
          loading="lazy"
          className="h-full w-full object-contain transition-transform duration-300 ease-out group-hover:scale-105"
        />

        {/* Quick-view button */}
        <button
          type="button"
          onClick={onOpenDetails}
          aria-label={`Ver detalhes de ${product.name}`}
          className="absolute top-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#2B1810]/10 bg-white/90 text-[#2B1810] shadow-xs transition-transform hover:scale-105 cursor-pointer"
        >
          <Eye className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Hover sensory scrim */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#2B1810]/90 via-[#2B1810]/60 to-transparent p-3.5 text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <div className="space-y-1 text-[11px]">
            <FlavorBar label="Doçura" value={product.sweetness} />
            <FlavorBar label="Acidez" value={product.tartness} />
            <FlavorBar label="Crocância" value={product.crunch} />
          </div>
        </div>
      </div>

      {/* E-commerce card body */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-[12px]">
          <span className="font-semibold" style={{ color: readableAccent }}>
            {product.isZeroVegan ? "Zero Açúcar & Vegano" : product.category}
          </span>
          <span className="inline-flex items-center gap-1 font-bold text-[#2B1810] tabular-nums">
            <Star
              className="h-3.5 w-3.5 fill-[#F4C430] text-[#D99B00]"
              aria-hidden="true"
            />
            {product.rating.toFixed(1)}
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenDetails}
          className="mt-1.5 text-left cursor-pointer"
        >
          <h3 className="font-display text-[19px] leading-snug font-bold text-[#2B1810] group-hover:text-[#D92B4B] transition-colors">
            {product.name}
          </h3>
        </button>

        <p className="mt-1 flex-1 text-[13px] leading-relaxed text-[#57423A]">
          {product.sensoryTagline}
        </p>

        {/* Price block */}
        <div className="mt-4 border-t border-[#2B1810]/8 pt-3.5 tabular-nums">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[22px] font-extrabold leading-none text-[#2B1810]">
              {formatBRL(product.price)}
            </span>
            <span className="text-[12px] font-semibold text-[#624D45]">
              {product.weight}
            </span>
          </div>
          <p className="mt-1 text-[12px] text-[#57423A]">
            Pix ou 5x de {formatBRL(product.price / 5)} sem juros
          </p>
        </div>

        {/* Primary Add to Cart CTA */}
        <button
          type="button"
          onClick={onAddToCart}
          className={`mt-4 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-[14px] font-bold transition-colors duration-150 cursor-pointer ${
            justAdded
              ? "bg-[#15803D] text-white"
              : "bg-[#2B1810] text-white hover:bg-[#D92B4B]"
          }`}
        >
          {justAdded ? (
            <>
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Adicionado à Sacola</span>
            </>
          ) : (
            <>
              <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Adicionar à Sacola</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
}

function FlavorBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-white/90">{label}</span>
      <div className="flex w-20 gap-1">
        {[1, 2, 3, 4, 5].map((step) => (
          <span
            key={step}
            className="h-1.5 flex-1 rounded-full"
            style={{
              backgroundColor:
                step <= value ? "#F4C430" : "rgba(255,255,255,0.25)",
            }}
          />
        ))}
      </div>
    </div>
  );
}
