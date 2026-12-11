import { sha256Bytes } from "./edge-crypto";
// @ts-expect-error plain browser module without type declarations
import { KITS, BUMP, findKit } from "../../../public/cart/cart-core.js";
import type { AovKitOption, RecoveryCampaign, RecoveryGroup, RecoverySettings } from "./types";

export interface CatalogItem {
  id: string;
  option: string;
  title: string;
  packs: number;
  dose: string;
  price: number;
  oldPrice: number;
  image: string;
}

const CATALOG: CatalogItem[] = KITS as CatalogItem[];
const BUMP_ITEM: CatalogItem = BUMP as CatalogItem;

// Stock registry synced with real Crocá 250 g SKUs. Admin/inventory can disable out-of-stock SKUs here.
export const IN_STOCK_SKUS: ReadonlySet<string> = new Set(CATALOG.map((k) => k.id));

export const DEFAULT_RECOVERY_SETTINGS: RecoverySettings = {
  unitCostBrl: 14.5,
  minMarginPct: 35,
  maxDiscountPct: 18,
  controlGroupPct: 10,
  sessionMaxOffers: 2,
  minCooldownSeconds: 45,
  enableMobileTriggers: true,
};

export const DEFAULT_RECOVERY_CAMPAIGNS: RecoveryCampaign[] = [
  {
    id: "cycle-01-first-exit",
    cycleNumber: 1,
    name: "Primeira tentativa de saída",
    trigger: "exit_intent",
    enabled: true,
    discountPct: 5,
    headline: "Ainda está decidindo? Temos uma surpresa para você.",
    subheadline: "Sua Crocá ficou ainda mais irresistível.",
    body: "Aproveite um benefício exclusivo nesta visita e finalize seu pedido direto no checkout.",
    ctaLabel: "Quero aproveitar",
    dismissLabel: "Não, obrigado. Continuar navegando.",
    badgeText: "Ciclo 01 · Oferta especial",
    ttlMinutes: 30,
    maxPerVisitorPerDay: 1,
    delaySeconds: 0,
    minCartItems: 0,
    maxCartItems: 0,
    requiresProductView: false,
    requiresReturningCart: false,
    requiresNextDayReturn: false,
    isAovUpsell: false,
    priority: 40,
  },
  {
    id: "cycle-02-indecision",
    cycleNumber: 2,
    name: "Visitante demonstra indecisão",
    trigger: "indecision_40s",
    enabled: true,
    discountPct: 5,
    headline: "Está difícil escolher seu sabor favorito? Que tal experimentar com um benefício especial?",
    subheadline: "Escolha sua Crocá 250 g com desconto aplicado automaticamente.",
    body: "Você seleciona seu sabor preferido e nós já aplicamos a condição especial direto no seu pedido.",
    ctaLabel: "Escolher meu sabor",
    dismissLabel: "Não, obrigado. Continuar navegando.",
    badgeText: "Ciclo 02 · Benefício especial",
    ttlMinutes: 30,
    maxPerVisitorPerDay: 1,
    delaySeconds: 40,
    minCartItems: 0,
    maxCartItems: 0,
    requiresProductView: false,
    requiresReturningCart: false,
    requiresNextDayReturn: false,
    isAovUpsell: false,
    priority: 30,
  },
  {
    id: "cycle-03-product-abandon",
    cycleNumber: 3,
    name: "Abandono da página do produto",
    trigger: "product_abandon",
    enabled: true,
    discountPct: 7,
    headline: "Antes de ir, que tal garantir sua Crocá com uma condição especial?",
    subheadline: "Seu sabor selecionado preservado para compra em um clique.",
    body: "Ative sua condição exclusiva agora e vá direto ao checkout sem precisar escolher tudo novamente.",
    ctaLabel: "Aproveitar oferta",
    dismissLabel: "Não, obrigado. Continuar navegando.",
    badgeText: "Ciclo 03 · Condição do produto",
    ttlMinutes: 30,
    maxPerVisitorPerDay: 1,
    delaySeconds: 0,
    minCartItems: 0,
    maxCartItems: 0,
    requiresProductView: true,
    requiresReturningCart: false,
    requiresNextDayReturn: false,
    isAovUpsell: false,
    priority: 50,
  },
  {
    id: "cycle-04-cart-abandon",
    cycleNumber: 4,
    name: "Abandono do carrinho",
    trigger: "cart_abandon",
    enabled: true,
    discountPct: 8,
    headline: "Seu momento Crocá está quase garantido! Preparamos um desconto para você.",
    subheadline: "Seus sabores e quantidades continuam salvos no carrinho.",
    body: "Finalize agora com seu desconto exclusivo aplicado automaticamente no checkout.",
    ctaLabel: "Finalizar meu pedido",
    dismissLabel: "Não, obrigado. Continuar navegando.",
    badgeText: "Ciclo 04 · Carrinho reservado",
    ttlMinutes: 45,
    maxPerVisitorPerDay: 1,
    delaySeconds: 0,
    minCartItems: 1,
    maxCartItems: null,
    requiresProductView: false,
    requiresReturningCart: false,
    requiresNextDayReturn: false,
    isAovUpsell: false,
    priority: 70,
  },
  {
    id: "cycle-05-cart-return",
    cycleNumber: 5,
    name: "Recuperação com incentivo maior",
    trigger: "cart_return",
    enabled: true,
    discountPct: 10,
    headline: "Você voltou! Temos uma condição especial para não deixar sua Crocá para depois.",
    subheadline: "Desconto ampliado para concluir o carrinho que você já montou.",
    body: "Seu pedido está pronto para ir direto ao checkout com a condição especial ativada.",
    ctaLabel: "Usar meu desconto",
    dismissLabel: "Não, obrigado. Continuar navegando.",
    badgeText: "Ciclo 05 · Bem-vindo de volta",
    ttlMinutes: 45,
    maxPerVisitorPerDay: 1,
    delaySeconds: 3,
    minCartItems: 1,
    maxCartItems: null,
    requiresProductView: false,
    requiresReturningCart: true,
    requiresNextDayReturn: false,
    isAovUpsell: false,
    priority: 80,
  },
  {
    id: "cycle-06-aov-upsell",
    cycleNumber: 6,
    name: "Oferta para aumentar o pedido",
    trigger: "single_pack_cart",
    enabled: true,
    discountPct: 8,
    headline: "Já pensou em experimentar mais um sabor? Seu pedido pode ficar ainda melhor.",
    subheadline: "Monte um kit com 2 ou 3 pacotes de 250 g com desconto progressivo.",
    body: "Compare os kits disponíveis em estoque e adicione ao checkout em um único clique.",
    ctaLabel: "Quero conhecer os kits",
    dismissLabel: "Não, obrigado. Continuar com 1 pacote.",
    badgeText: "Ciclo 06 · Kits progressivos",
    ttlMinutes: 45,
    maxPerVisitorPerDay: 1,
    delaySeconds: 2,
    minCartItems: 1,
    maxCartItems: 1,
    requiresProductView: false,
    requiresReturningCart: false,
    requiresNextDayReturn: false,
    isAovUpsell: true,
    priority: 65,
  },
  {
    id: "cycle-07-last-chance",
    cycleNumber: 7,
    name: "Última oportunidade de recuperação",
    trigger: "last_chance_return",
    enabled: true,
    discountPct: 12,
    headline: "Última condição especial desta visita: aproveite sua Crocá com desconto.",
    subheadline: "Nossa melhor condição automática para concluir seu pedido hoje.",
    body: "Oferta individual válida somente para esta visita, aplicada automaticamente no checkout.",
    ctaLabel: "Garantir minha oferta",
    dismissLabel: "Não, obrigado. Continuar navegando.",
    badgeText: "Ciclo 07 · Última condição",
    ttlMinutes: 30,
    maxPerVisitorPerDay: 1,
    delaySeconds: 0,
    minCartItems: 0,
    maxCartItems: null,
    requiresProductView: false,
    requiresReturningCart: false,
    requiresNextDayReturn: false,
    isAovUpsell: false,
    priority: 85,
  },
  {
    id: "cycle-08-returning-day",
    cycleNumber: 8,
    name: "Recuperação após nova visita",
    trigger: "returning_next_day",
    enabled: true,
    discountPct: 10,
    headline: "Que bom ter você de volta! Sua próxima experiência Crocá pode começar com uma condição especial.",
    subheadline: "Oferta personalizada para o sabor que você conferiu.",
    body: "Preparamos uma condição exclusiva de retorno para você finalizar sua Crocá em um clique.",
    ctaLabel: "Quero aproveitar",
    dismissLabel: "Não, obrigado. Continuar navegando.",
    badgeText: "Ciclo 08 · Oferta personalizada",
    ttlMinutes: 60,
    maxPerVisitorPerDay: 1,
    delaySeconds: 4,
    minCartItems: 0,
    maxCartItems: null,
    requiresProductView: false,
    requiresReturningCart: false,
    requiresNextDayReturn: true,
    isAovUpsell: false,
    priority: 90,
  },
];

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function findCatalogItem(id: string): CatalogItem | null {
  if (id === BUMP_ITEM.id) return BUMP_ITEM;
  return (findKit(id) as CatalogItem | null) ?? CATALOG.find((item) => item.id === id) ?? null;
}

/**
 * Computes the maximum discount percentage allowed without breaching the configured minimum gross margin.
 * Margin formula: (netPrice - unitCost) / netPrice >= minMarginPct / 100
 * => netPrice >= unitCost / (1 - minMarginPct / 100)
 */
export function computeMaxAllowedDiscountPct(
  items: { id: string; qty: number }[],
  settings: RecoverySettings,
): number {
  const validLines = items
    .map((i) => ({ item: findCatalogItem(i.id), qty: Math.max(0, Math.floor(i.qty)) }))
    .filter((l): l is { item: CatalogItem; qty: number } => l.item !== null && l.qty > 0);

  const fallbackPrice = CATALOG[0]?.price ?? 35.89;
  const subtotal = validLines.length
    ? validLines.reduce((sum, l) => sum + l.item.price * l.qty, 0)
    : fallbackPrice;
  const totalPacks = validLines.length
    ? validLines.reduce((sum, l) => sum + l.item.packs * l.qty, 0)
    : 1;

  if (subtotal <= 0) return 0;

  const totalCost = settings.unitCostBrl * totalPacks;
  const minMarginRatio = Math.min(0.9, Math.max(0, settings.minMarginPct / 100));
  const minRequiredRevenue = totalCost / (1 - minMarginRatio);

  if (subtotal <= minRequiredRevenue) return 0;

  const marginHeadroomPct = ((subtotal - minRequiredRevenue) / subtotal) * 100;
  const capped = Math.min(settings.maxDiscountPct, Math.max(0, marginHeadroomPct));
  return Math.floor(capped * 10) / 10;
}

export function enforceMarginGuardrail(
  requestedDiscountPct: number,
  items: { id: string; qty: number }[],
  settings: RecoverySettings,
): { effectiveDiscountPct: number; maxAllowedPct: number; cappedByMargin: boolean } {
  const cleanRequested = Math.max(0, Math.min(100, requestedDiscountPct));
  const maxAllowedPct = computeMaxAllowedDiscountPct(items, settings);
  const effectiveDiscountPct = Math.min(cleanRequested, maxAllowedPct);
  return {
    effectiveDiscountPct: round2(effectiveDiscountPct),
    maxAllowedPct: round2(maxAllowedPct),
    cappedByMargin: effectiveDiscountPct < cleanRequested,
  };
}

/**
 * Deterministic visitor bucketing into control vs treatment group based on SHA-256 hash.
 * Ensures a visitor always stays in the same experiment bucket across pageviews.
 */
export function assignVisitorGroup(visitorId: string, controlGroupPct: number): RecoveryGroup {
  const clamped = Math.max(0, Math.min(50, controlGroupPct));
  if (clamped <= 0) return "treatment";
  const hash = sha256Bytes(new TextEncoder().encode(`croca-recovery-v1:${visitorId}`));
  const uint16 = ((hash[0] ?? 0) << 8) | (hash[1] ?? 0);
  const bucket = (uint16 % 10000) / 100; // 0.00 .. 99.99
  return bucket < clamped ? "control" : "treatment";
}

/**
 * Builds curated 2-pack and 3-pack AOV upsell kits from real in-stock 250 g SKUs,
 * respecting margin guardrails and never offering out-of-stock flavors.
 */
export function buildAovKitOptions(
  primaryFlavorId: string | null | undefined,
  settings: RecoverySettings,
  baseCampaignDiscountPct: number,
  stockSet: ReadonlySet<string> = IN_STOCK_SKUS,
): AovKitOption[] {
  const inStockCatalog = CATALOG.filter((k) => stockSet.has(k.id));
  if (inStockCatalog.length < 2) return [];

  const primary =
    inStockCatalog.find((k) => k.id === primaryFlavorId) ??
    inStockCatalog.find((k) => k.id === "croca-leite") ??
    inStockCatalog[0];
  if (!primary) return [];

  const secondaryCandidates = inStockCatalog.filter((k) => k.id !== primary.id);
  const second =
    secondaryCandidates.find((k) => k.id === "croca-branco") ??
    secondaryCandidates.find((k) => k.id === "croca-rubi") ??
    secondaryCandidates[0];
  const third =
    secondaryCandidates.find((k) => k.id !== second?.id && k.id === "croca-rubi") ??
    secondaryCandidates.find((k) => k.id !== second?.id && k.id === "croca-limao") ??
    secondaryCandidates.find((k) => k.id !== second?.id);

  const options: AovKitOption[] = [];

  if (second) {
    const duoItems = [
      { id: primary.id, title: primary.title, qty: 1 },
      { id: second.id, title: second.title, qty: 1 },
    ];
    const regularTotal = round2(primary.price + second.price);
    const desiredPct = Math.max(6, Math.min(baseCampaignDiscountPct, 10));
    const { effectiveDiscountPct } = enforceMarginGuardrail(desiredPct, duoItems, settings);
    const finalTotal = round2(regularTotal * (1 - effectiveDiscountPct / 100));
    const savings = round2(regularTotal - finalTotal);
    const cogs = settings.unitCostBrl * 2;
    const marginPct = finalTotal > 0 ? round2(((finalTotal - cogs) / finalTotal) * 100) : 0;

    options.push({
      id: `kit-2-${primary.id}-${second.id}`,
      name: "Kit Dupla Crocá (2 pacotes · 500 g)",
      subtitle: `${primary.title} + ${second.title}`,
      packs: 2,
      totalGrams: 500,
      items: duoItems,
      regularTotalBrl: regularTotal,
      discountPct: effectiveDiscountPct,
      finalTotalBrl: finalTotal,
      savingsBrl: savings,
      marginPct,
      inStock: stockSet.has(primary.id) && stockSet.has(second.id),
      badge: "Mais pedido em dupla",
      image: "/croca/embalagens/linha-completa.webp?v=3",
    });
  }

  if (second && third) {
    const trioItems = [
      { id: primary.id, title: primary.title, qty: 1 },
      { id: second.id, title: second.title, qty: 1 },
      { id: third.id, title: third.title, qty: 1 },
    ];
    const regularTotal = round2(primary.price + second.price + third.price);
    const desiredPct = Math.max(10, Math.min(baseCampaignDiscountPct + 4, 14));
    const { effectiveDiscountPct } = enforceMarginGuardrail(desiredPct, trioItems, settings);
    const finalTotal = round2(regularTotal * (1 - effectiveDiscountPct / 100));
    const savings = round2(regularTotal - finalTotal);
    const cogs = settings.unitCostBrl * 3;
    const marginPct = finalTotal > 0 ? round2(((finalTotal - cogs) / finalTotal) * 100) : 0;

    options.push({
      id: `kit-3-${primary.id}-${second.id}-${third.id}`,
      name: "Kit Trio Degustação (3 pacotes · 750 g)",
      subtitle: `${primary.title} + ${second.title} + ${third.title}`,
      packs: 3,
      totalGrams: 750,
      items: trioItems,
      regularTotalBrl: regularTotal,
      discountPct: effectiveDiscountPct,
      finalTotalBrl: finalTotal,
      savingsBrl: savings,
      marginPct,
      inStock: stockSet.has(primary.id) && stockSet.has(second.id) && stockSet.has(third.id),
      badge: "Frete Grátis + Maior desconto",
      image: "/croca/embalagens/mix-3-sabores.webp?v=3",
    });
  }

  return options.filter((o) => o.inStock);
}
