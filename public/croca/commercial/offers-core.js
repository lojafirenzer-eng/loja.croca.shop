// Pure commercial offer rules for Crocá (no DOM).
// Reuses the existing catalog, pricing, coupon, and shipping rules from /cart/cart-core.js
// so storefront totals always match the cart drawer, /checkout, and /api/public/payment 100%.

import {
  KITS,
  COUPONS,
  FREE_SHIPPING_MIN,
  FLAT_SHIPPING,
  findKit,
  summarize,
  formatBRL,
} from "../../cart/cart-core.js";

export { KITS, COUPONS, FREE_SHIPPING_MIN, FLAT_SHIPPING, findKit, summarize, formatBRL };

const round2 = (n) => Math.round(n * 100) / 100;

export const DEFAULT_COUPON = ""; // preço único, sem cupom
export const UNIT_PRICE = KITS[0]?.price ?? 35.89;
export const PACK_GRAMS = 250;

export function formatWeight(grams) {
  if (grams < 1000) return `${grams} g`;
  const kg = grams / 1000;
  const formatted = Number.isInteger(kg)
    ? String(kg)
    : Number(kg.toFixed(2)).toString().replace(".", ",");
  return `${formatted} kg`;
}

// Progressive quantity tiers in the hero buy box (1, 2, and 3 packs).
// Selecting a tier updates the original quantity selector so clicking
// "Adicionar ao carrinho" adds the exact chosen tier to the cart.
export const PROGRESSIVE_TIERS = [
  {
    id: "tier-1",
    qty: 1,
    grams: 250,
    weightLabel: "250 g",
    label: "1 pacote",
    subtitle: "Para experimentar",
    badge: "",
    packsVisual: 1,
    mode: "single",
    highlight: false,
  },
  {
    id: "tier-2",
    qty: 2,
    grams: 500,
    weightLabel: "500 g",
    label: "2 pacotes",
    subtitle: "Falta 1 p/ frete grátis",
    badge: "Dupla",
    packsVisual: 2,
    mode: "single",
    highlight: false,
  },
  {
    id: "tier-3",
    qty: 3,
    grams: 750,
    weightLabel: "750 g",
    label: "3 pacotes",
    subtitle: "Frete grátis incluso",
    badge: "Para provar",
    packsVisual: 3,
    mode: "single",
    highlight: true,
  },
];

// Post-add-to-cart weight upgrade tiers shown inside the cart drawer (250 g, 500 g, 1,25 kg, 2,5 kg).
export const CART_WEIGHT_TIERS = [
  {
    id: "weight-250g",
    grams: 250,
    weightLabel: "250 g",
    packs: 1,
    subtitle: "1 pacote",
    badge: "",
    packsVisual: 1,
    highlight: false,
  },
  {
    id: "weight-500g",
    grams: 500,
    weightLabel: "500 g",
    packs: 2,
    subtitle: "2 pacotes",
    badge: "",
    packsVisual: 2,
    highlight: false,
  },
  {
    id: "weight-1250g",
    grams: 1250,
    weightLabel: "1,25 kg",
    packs: 5,
    subtitle: "5 pacotes · Frete grátis",
    badge: "Mais pedido",
    packsVisual: 3,
    highlight: true,
  },
  {
    id: "weight-2500g",
    grams: 2500,
    weightLabel: "2,5 kg",
    packs: 10,
    subtitle: "10 pacotes · Frete grátis",
    badge: "Família",
    packsVisual: 4,
    highlight: false,
  },
];

// Curated ready-to-buy combos & kits using real KITS IDs across 500 g, 750 g, 1,25 kg, 1,75 kg, and 2,5 kg.
export const COMBO_KITS = [
  {
    id: "combo-dupla-classica",
    title: "Dupla Clássica (500 g)",
    eyebrow: "2 pacotes · 500 g",
    category: "500g",
    grams: 500,
    description: "Os dois favoritos para começar: chocolate ao leite cremoso + chocolate branco aveludado.",
    image: null,
    tags: ["2 × 250 g", "Clássicos"],
    items: [
      { id: "croca-leite", qty: 1 },
      { id: "croca-branco", qty: 1 },
    ],
  },
  {
    id: "combo-dupla-contraste",
    title: "Dupla Frutada & Cítrica (500 g)",
    eyebrow: "2 pacotes · 500 g",
    category: "500g",
    grams: 500,
    description: "Combinação surpreendente: cacau rubi rosado com o frescor do limão siciliano.",
    image: null,
    tags: ["2 × 250 g", "Diferentes"],
    items: [
      { id: "croca-rubi", qty: 1 },
      { id: "croca-limao", qty: 1 },
    ],
  },
  {
    id: "combo-dupla-zero",
    title: "Dupla Zero Açúcar & Vegano (500 g)",
    eyebrow: "2 pacotes · Zero",
    category: "zero",
    grams: 500,
    description: "Um pacote Preto Zero e um Branco Zero — 100% origem vegetal e sem adição de açúcar.",
    image: null,
    tags: ["2 × 250 g", "Zero açúcar", "Vegano"],
    items: [
      { id: "croca-zero-preto", qty: 1 },
      { id: "croca-zero-branco", qty: 1 },
    ],
  },
  {
    id: "combo-mix-favoritos",
    title: "Trio Mais Pedido (750 g)",
    eyebrow: "Mais vendido · 750 g",
    category: "750g",
    grams: 750,
    description: "Os 3 campeões de recompra: cremoso ao leite, frutado rubi e cítrico limão siciliano.",
    image: "/croca/embalagens/mix-3-sabores.webp?v=3",
    tags: ["3 × 250 g", "Frete grátis"],
    items: [
      { id: "croca-leite", qty: 1 },
      { id: "croca-rubi", qty: 1 },
      { id: "croca-limao", qty: 1 },
    ],
  },
  {
    id: "combo-chocolatras",
    title: "Trio Chocolatras (750 g)",
    eyebrow: "Clássicos · 750 g",
    category: "750g",
    grams: 750,
    description: "Três intensidades de chocolate: ao leite, branco aveludado e 70% cacau marcante.",
    image: null,
    tags: ["3 × 250 g", "Frete grátis"],
    items: [
      { id: "croca-leite", qty: 1 },
      { id: "croca-branco", qty: 1 },
      { id: "croca-70", qty: 1 },
    ],
  },
  {
    id: "combo-zero-vegano",
    title: "Trio Zero & Vegano (750 g)",
    eyebrow: "Zero açúcar · 750 g",
    category: "zero",
    grams: 750,
    description: "100% origem vegetal com frete grátis: dois pacotes Preto Zero e um Branco Zero.",
    image: null,
    tags: ["3 × 250 g", "Zero açúcar", "Vegano", "Frete grátis"],
    items: [
      { id: "croca-zero-preto", qty: 2 },
      { id: "croca-zero-branco", qty: 1 },
    ],
  },
  {
    id: "combo-degustacao-1250g",
    title: "Kit Degustação 5 Sabores (1,25 kg)",
    eyebrow: "1,25 kg · 5 sabores",
    category: "1250g",
    grams: 1250,
    description: "Os 5 sabores tradicionais reunidos: Ao Leite, Branco, Rubi, Limão Siciliano e 70% Cacau.",
    image: null,
    tags: ["5 × 250 g", "1,25 kg", "Frete grátis"],
    items: [
      { id: "croca-leite", qty: 1 },
      { id: "croca-branco", qty: 1 },
      { id: "croca-rubi", qty: 1 },
      { id: "croca-limao", qty: 1 },
      { id: "croca-70", qty: 1 },
    ],
  },
  {
    id: "combo-zero-intenso-1250g",
    title: "Kit 1,25 kg Zero & Cacau Intenso",
    eyebrow: "1,25 kg · Zero + 70%",
    category: "zero",
    grams: 1250,
    description: "Para quem prefere menos doce: 2× Preto Zero, 2× Branco Zero e 1× 70% Cacau.",
    image: null,
    tags: ["5 × 250 g", "Zero açúcar", "Frete grátis"],
    items: [
      { id: "croca-zero-preto", qty: 2 },
      { id: "croca-zero-branco", qty: 2 },
      { id: "croca-70", qty: 1 },
    ],
  },
  {
    id: "combo-colecao-7",
    title: "Coleção Completa 7 Sabores (1,75 kg)",
    eyebrow: "Todos os sabores · 1,75 kg",
    category: "bulk",
    grams: 1750,
    description: "Um pacote de 250 g de cada um dos 7 sabores Crocá — do clássico ao rubi e os dois zero açúcar.",
    image: "/croca/embalagens/linha-completa.webp?v=3",
    tags: ["7 × 250 g", "Todos os sabores", "Frete grátis"],
    items: KITS.map((k) => ({ id: k.id, qty: 1 })),
  },
  {
    id: "combo-familia-2500g",
    title: "Mega Kit Família 2,5 kg (10 pacotes)",
    eyebrow: "2,5 kg · Melhor para dividir",
    category: "bulk",
    grams: 2500,
    description: "A linha completa (7 sabores) + 3 pacotes extras dos campeões Ao Leite, Rubi e Branco.",
    image: "/croca/embalagens/linha-completa.webp?v=3",
    tags: ["10 × 250 g", "2,5 kg", "Frete grátis"],
    items: [
      { id: "croca-leite", qty: 2 },
      { id: "croca-branco", qty: 2 },
      { id: "croca-rubi", qty: 2 },
      { id: "croca-limao", qty: 1 },
      { id: "croca-70", qty: 1 },
      { id: "croca-zero-preto", qty: 1 },
      { id: "croca-zero-branco", qty: 1 },
    ],
  },
];

// Curated giftable kits with suggested occasions
export const GIFT_KITS = [
  {
    id: "gift-trio-carinho",
    title: "Kit Presente Trio Carinho (750 g)",
    occasion: "Aniversário · Mimo especial",
    description: "Combinação equilibrada com Ao Leite, Branco e Rubi (3 × 250 g) — visual delicado e sabor que agrada a todos.",
    image: "/croca/embalagens/rubi.webp?v=3",
    badge: "Pronto para presentear",
    items: [
      { id: "croca-leite", qty: 1 },
      { id: "croca-branco", qty: 1 },
      { id: "croca-rubi", qty: 1 },
    ],
  },
  {
    id: "gift-degustacao-5",
    title: "Kit Degustação Presente (1,25 kg)",
    occasion: "Casais · Agradecimento · Família",
    description: "Os 5 sabores clássicos da linha Crocá (5 × 250 g) para uma experiência completa de degustação em casa.",
    image: "/croca/embalagens/mix-3-sabores.webp?v=3",
    badge: "Frete grátis",
    items: [
      { id: "croca-leite", qty: 1 },
      { id: "croca-branco", qty: 1 },
      { id: "croca-rubi", qty: 1 },
      { id: "croca-limao", qty: 1 },
      { id: "croca-70", qty: 1 },
    ],
  },
  {
    id: "gift-colecao-7",
    title: "Coleção Presente Completa (1,75 kg)",
    occasion: "Datas comemorativas · Presente premium",
    description: "Todos os 7 pacotes selados de 250 g, incluindo as duas versões zero açúcar & veganas para ninguém ficar de fora.",
    image: "/croca/embalagens/linha-completa.webp?v=3",
    badge: "Coleção completa",
    items: KITS.map((k) => ({ id: k.id, qty: 1 })),
  },
];

export const CUSTOM_KIT_SIZES = [
  { size: 3, label: "Kit 3 pacotes", note: "Desbloqueia Frete Grátis" },
  { size: 5, label: "Kit 5 pacotes", note: "Frete Grátis · ideal p/ dividir" },
  { size: 7, label: "Kit 7 pacotes", note: "Frete Grátis · estoque completo" },
];

// Curated flavor pairing graph for intelligent recommendations
const PAIRING_MAP = {
  "croca-leite": [
    { id: "croca-rubi", reason: "Contraste frutado e cor naturalmente rosada" },
    { id: "croca-limao", reason: "Perfume cítrico que equilibra o chocolate ao leite" },
    { id: "croca-70", reason: "Para alternar com notas intensas de cacau" },
  ],
  "croca-branco": [
    { id: "croca-70", reason: "Equilíbrio entre doce aveludado e cacau intenso" },
    { id: "croca-rubi", reason: "Dupla suave com acidez delicada" },
    { id: "croca-limao", reason: "Combinação refrescante e cremosa" },
  ],
  "croca-rubi": [
    { id: "croca-leite", reason: "O clássico cremoso para acompanhar o rubi" },
    { id: "croca-limao", reason: "Mix vibrante: frutado + cítrico" },
    { id: "croca-branco", reason: "Realça as notas suaves do cacau rubi" },
  ],
  "croca-limao": [
    { id: "croca-rubi", reason: "Par favorito de quem gosta de sabores diferentes" },
    { id: "croca-branco", reason: "Suaviza o toque cítrico com cremosidade" },
    { id: "croca-leite", reason: "Clássico garantido para completar o mix" },
  ],
  "croca-70": [
    { id: "croca-zero-preto", reason: "Mesma intensidade, versão zero açúcar e vegana" },
    { id: "croca-leite", reason: "Para variar entre intenso e cremoso" },
    { id: "croca-rubi", reason: "Contraste frutado após o cacau 70%" },
  ],
  "croca-zero-preto": [
    { id: "croca-zero-branco", reason: "Complete a dupla 100% zero açúcar e vegana" },
    { id: "croca-70", reason: "Para quem ama notas marcantes de cacau" },
    { id: "croca-rubi", reason: "Opção frutada para dividir com a família" },
  ],
  "croca-zero-branco": [
    { id: "croca-zero-preto", reason: "Complete a dupla 100% zero açúcar e vegana" },
    { id: "croca-branco", reason: "Perfil cremoso similar para compartilhar" },
    { id: "croca-limao", reason: "Toque cítrico leve para variar" },
  ],
};

/**
 * Computes complete, honest pricing for any list of { id, qty } items using cart-core.js.
 */
export function priceBundle(items, { coupon = DEFAULT_COUPON } = {}) {
  const base = summarize(items, { coupon: null, cep: "01310000" });
  const withCoupon = coupon && COUPONS[coupon] ? summarize(items, { coupon, cep: "01310000" }) : base;
  const packCount = base.count;
  const unitBase = packCount > 0 ? round2(base.subtotal / packCount) : 0;
  const unitWithCoupon = packCount > 0 ? round2((withCoupon.subtotal - withCoupon.discount) / packCount) : 0;
  const shippingSaved = base.freeShipping ? FLAT_SHIPPING : 0;
  const catalogSavings = round2(Math.max(0, base.oldSubtotal - base.subtotal));
  const totalSavingsWithCoupon = round2(catalogSavings + withCoupon.discount + shippingSaved);
  const discountPct = base.oldSubtotal > 0 ? Math.round((1 - base.subtotal / base.oldSubtotal) * 100) : 0;

  return {
    packCount,
    subtotal: base.subtotal,
    oldSubtotal: base.oldSubtotal,
    freeShipping: base.freeShipping,
    remainingForFree: base.remainingForFree,
    shippingSaved,
    couponCode: coupon && COUPONS[coupon] ? coupon : null,
    couponDiscount: withCoupon.discount,
    totalWithCoupon: round2(Math.max(0, withCoupon.subtotal - withCoupon.discount)),
    unitBase,
    unitWithCoupon,
    catalogSavings,
    totalSavingsWithCoupon,
    discountPct,
  };
}

/**
 * Computes progressive tier metrics for a given flavor (defaulting to Ao Leite).
 */
export function buildProgressiveTiers(flavorId = "croca-leite") {
  const flavor = findKit(flavorId) || KITS[0];
  return PROGRESSIVE_TIERS.map((tier) => {
    const items =
      tier.mode === "all-flavors"
        ? KITS.map((k) => ({ id: k.id, qty: 1 }))
        : [{ id: flavor.id, qty: tier.qty }];
    const pricing = priceBundle(items);
    return {
      ...tier,
      flavorId: flavor.id,
      items,
      pricing,
    };
  });
}

/**
 * Validates custom kit selections against a chosen target size (3, 5, or 7).
 */
export function evaluateCustomKit(selections, targetSize = 3) {
  const validSize = CUSTOM_KIT_SIZES.some((s) => s.size === targetSize) ? targetSize : 3;
  const entries = Object.entries(selections || {})
    .map(([id, qty]) => ({ id, qty: Math.max(0, Math.floor(Number(qty) || 0)) }))
    .filter((e) => e.qty > 0 && Boolean(findKit(e.id)));

  const selectedCount = entries.reduce((sum, e) => sum + e.qty, 0);
  const remaining = Math.max(0, validSize - selectedCount);
  const isComplete = selectedCount === validSize;
  const isOver = selectedCount > validSize;
  const pricing = priceBundle(entries);

  return {
    targetSize: validSize,
    entries,
    selectedCount,
    remaining,
    isComplete,
    isOver,
    progress: Math.min(1, selectedCount / validSize),
    pricing,
  };
}

/**
 * Returns up to `limit` personalized recommendations based on the currently viewed flavor
 * and existing cart items (prioritizing flavors not yet in the cart).
 */
export function getRecommendations(selectedFlavorId = "croca-leite", cartItems = [], limit = 3) {
  const inCartIds = new Set((cartItems || []).filter((i) => i && i.qty > 0).map((i) => i.id));
  const basePairings = PAIRING_MAP[selectedFlavorId] || PAIRING_MAP["croca-leite"];

  const candidates = [];
  const seen = new Set([selectedFlavorId]);

  for (const p of basePairings) {
    const kit = findKit(p.id);
    if (kit && !seen.has(kit.id)) {
      seen.add(kit.id);
      candidates.push({ kit, reason: p.reason, inCart: inCartIds.has(kit.id) });
    }
  }

  for (const kit of KITS) {
    if (!seen.has(kit.id)) {
      seen.add(kit.id);
      candidates.push({
        kit,
        reason: "Sabor da linha Crocá para variar seu mix",
        inCart: inCartIds.has(kit.id),
      });
    }
  }

  // Prioritize flavors not yet in cart while keeping pairing order
  candidates.sort((a, b) => Number(a.inCart) - Number(b.inCart));
  return candidates.slice(0, limit);
}

/**
 * Builds post-add-to-cart weight tiers (250 g, 500 g, 1,25 kg, 2,5 kg) anchored on the
 * customer's current cart pack count and primary flavor.
 */
export function buildCartWeightTiers(currentPacks = 1, anchorFlavorId = "croca-leite") {
  const anchor = findKit(anchorFlavorId) || KITS[0];
  return CART_WEIGHT_TIERS.map((tier) => {
    const pricing = priceBundle([{ id: anchor.id, qty: tier.packs }]);
    const deltaPacks = Math.max(0, tier.packs - currentPacks);
    const status =
      currentPacks === tier.packs
        ? "current"
        : currentPacks > tier.packs
          ? "reached"
          : "upgrade";
    return {
      ...tier,
      anchorFlavorId: anchor.id,
      anchorImage: anchor.image,
      deltaPacks,
      status,
      pricing,
    };
  });
}

/**
 * Computes progressive cart milestones, 250g/500g/1,25kg/2,5kg weight upgrade tiers,
 * and smart cross-sell offers for the existing cart drawer.
 */
export function getCartOffers(cartState = { items: [], coupon: DEFAULT_COUPON }) {
  const items = Array.isArray(cartState?.items) ? cartState.items : [];
  const coupon = cartState?.coupon ?? DEFAULT_COUPON;
  const summary = summarize(items, { coupon });
  const currentGrams = summary.count * PACK_GRAMS;
  const currentWeightLabel = formatWeight(currentGrams);
  const packsToFreeShipping = summary.freeShipping ? 0 : Math.ceil(summary.remainingForFree / UNIT_PRICE);

  // Next milestone messaging
  let milestoneTitle = "";
  let milestoneDetail = "";
  let milestoneLevel = 0;

  if (summary.count === 0) {
    milestoneTitle = "Monte seu mix a partir de 750 g";
    milestoneDetail = "Adicione 3 pacotes (750 g) para montar seu mix.";
    milestoneLevel = 0;
  } else if (!summary.freeShipping) {
    milestoneTitle =
      packsToFreeShipping === 1
        ? `Você está levando ${currentWeightLabel} · falta só 1 pacote p/ Frete Grátis!`
        : `Você está levando ${currentWeightLabel} · faltam ${packsToFreeShipping} pacotes p/ Frete Grátis!`;
    milestoneDetail = `Complete 750 g ou turbine para 1,25 kg e economize ${formatBRL(FLAT_SHIPPING)} no envio.`;
    milestoneLevel = 1;
  } else if (summary.count < 5) {
    milestoneTitle = `${currentWeightLabel} no carrinho · Frete Grátis desbloqueado!`;
    milestoneDetail =
      coupon && COUPONS[coupon]
        ? `Cupom ${coupon} ativo (-${formatBRL(summary.discount)}). Suba para 1,25 kg ou 2,5 kg em 1 clique.`
        : "Mesmo preço no Pix e no cartão.";
    milestoneLevel = 2;
  } else {
    milestoneTitle = `${currentWeightLabel} no carrinho · Benefício máximo ativo!`;
    milestoneDetail = `Frete Grátis garantido · economia total de ${formatBRL(round2(Math.max(0, summary.oldSubtotal - summary.subtotal) + summary.discount + FLAT_SHIPPING))}.`;
    milestoneLevel = 3;
  }

  // Anchor recommendations & weight upgrades on the last flavor added to the cart
  const anchorId = items.length ? items[items.length - 1].id : "croca-leite";
  const weightTiers = buildCartWeightTiers(summary.count, anchorId);
  const inCartSet = new Set(items.filter((i) => i.qty > 0).map((i) => i.id));
  const suggestions = getRecommendations(anchorId, items, 4)
    .filter((r) => !inCartSet.has(r.kit.id))
    .slice(0, 2);

  // Fallback if all 7 flavors are already in cart
  const finalSuggestions = suggestions.length
    ? suggestions
    : [
        {
          kit: findKit("croca-leite") || KITS[0],
          reason: "Garanta um pacote extra do clássico Ao Leite",
          inCart: true,
        },
        {
          kit: findKit("croca-rubi") || KITS[2],
          reason: "Pacote extra do favorito diferente da linha",
          inCart: true,
        },
      ];

  return {
    summary,
    currentGrams,
    currentWeightLabel,
    packsToFreeShipping,
    milestoneLevel,
    milestoneTitle,
    milestoneDetail,
    weightTiers,
    suggestions: finalSuggestions,
  };
}
