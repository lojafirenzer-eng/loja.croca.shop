// Typed access to the store's cart rules (public/cart/cart-core.js) and the cart saved by the drawer.
// @ts-expect-error plain browser module without type declarations
import * as core from "../../public/cart/cart-core.js";

export type Kit = {
  id: string;
  slug?: string;
  option: string;
  title: string;
  packs: number;
  dose: string;
  price: number;
  oldPrice: number;
  image: string;
  isTemporaryTestPrice?: boolean;
  availableForSale?: boolean;
  bundle?: boolean;
  flavors?: string[];
};
export type CartItem = { id: string; qty: number };
export type CartLine = CartItem & { kit: Kit };
export type PaymentMethod = "pix" | "card";
export type ShippingMethodId = "correios-gratis" | "sedex" | "correios-expresso";
export type ShippingOption = {
  id: ShippingMethodId;
  carrier: string;
  name: string;
  service: string;
  eta: string;
  price: number;
  logo: string;
  badge: string | null;
};
export type CartSummary = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  oldSubtotal: number;
  discount: number;
  freeShipping: boolean;
  remainingForFree: number;
  progress: number;
  shipping: number | null;
  shippingMethod?: ShippingMethodId | null;
  total: number;
  installment: number;
};
export type PixResult = {
  transaction: string | null;
  code: string;
  amount: number;
  status: string;
  pix: string;
  qrImage?: string;
  qrSvg?: string;
  expiresAt?: string | null;
  email?: string;
  contents?: { content_id: string; content_type: "product"; content_name: string; price: number; quantity: number }[];
  createdAt: number;
};
export type RecoveryOfferState = {
  token: string;
  tokenId?: string;
  code: string;
  campaignId: string;
  discountPct: number;
  expiresAt: number;
  label?: string;
};
export type CartState = {
  items: CartItem[];
  coupon: string | null;
  cep: string;
  pix: PixResult | null;
  recovery?: RecoveryOfferState | null;
};

type Core = {
  KITS: Kit[];
  BUNDLES: Kit[];
  PACK_DISCOUNT: Record<number, number>;
  FLAVOR_SLUGS: string[];
  FREE_CHOICE_SIZES: number[];
  freeChoiceId: (size: number, slugs: string[]) => string;
  CATALOG_PRODUCTS: Kit[];
  BUMP: Kit;
  MAX_INSTALLMENTS: number;
  COUPONS: Record<string, number>;
  PRODUCT_NAME: string;
  FREE_SHIPPING_MIN: number;
  DISPATCH_ORIGIN: string;
  SHIPPING_METHODS: ShippingOption[];
  findKit: (id: string) => Kit | null;
  isSellableKit: (idOrKit: string | Kit | null) => boolean;
  findShippingMethod: (id: string) => ShippingOption | null;
  addItem: (items: CartItem[], id: string, qty?: number) => CartItem[];
  setQty: (items: CartItem[], id: string, qty: number) => CartItem[];
  normalizeCoupon: (code: unknown) => string | null;
  isValidCep: (v: unknown) => boolean;
  isValidCpf: (v: unknown) => boolean;
  isValidPhone: (v: unknown) => boolean;
  summarize: (
    items: CartItem[],
    opts?: { coupon?: string | null; cep?: string | null; method?: PaymentMethod; shippingMethod?: ShippingMethodId | null },
  ) => CartSummary;
  formatBRL: (n: number) => string;
};

const c = core as Core;
export const { KITS, BUNDLES, PACK_DISCOUNT, FLAVOR_SLUGS, FREE_CHOICE_SIZES, freeChoiceId, CATALOG_PRODUCTS, BUMP, MAX_INSTALLMENTS, COUPONS, PRODUCT_NAME, FREE_SHIPPING_MIN, DISPATCH_ORIGIN, SHIPPING_METHODS } = c;
export const { findKit, isSellableKit, findShippingMethod, addItem, setQty, normalizeCoupon, isValidCep, isValidCpf, isValidPhone, summarize, formatBRL } = c;

// Small (160px) copies of the old kit photos live in public/images/thumbs/; Crocá flavor images are light SVGs and are used as they are.
export const thumb = (src: string) => (src.startsWith("/images/") ? src.replace("/images/", "/images/thumbs/") : src);

// Same storage keys and shape as the cart drawer (public/cart/ps-cart.js).
const STORAGE_KEY = "ps-cart-v1";
const TRACKING_KEY = "ps-tracking-v1";
const VISITOR_KEY = "croca-recovery-vid-v1";
const PURCHASED_KEY = "croca-purchased-v1";
const PIX_TTL_MS = 60 * 60 * 1000;

export function loadCart(): CartState {
  try {
    const s = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    const pix = s.pix && s.pix.pix && Date.now() - (s.pix.createdAt || 0) < PIX_TTL_MS ? s.pix : null;
    const recovery =
      s.recovery &&
      typeof s.recovery.token === "string" &&
      typeof s.recovery.code === "string" &&
      typeof s.recovery.campaignId === "string" &&
      typeof s.recovery.discountPct === "number" &&
      typeof s.recovery.expiresAt === "number" &&
      s.recovery.expiresAt > Date.now()
        ? (s.recovery as RecoveryOfferState)
        : null;
    const rawItems: CartItem[] = Array.isArray(s.items) ? s.items : [];
    const safeItems = rawItems.filter((item) => item && typeof item.id === "string" && isSellableKit(item.id));
    return {
      items: safeItems,
      coupon: recovery ? null : s.coupon === "" ? "" : normalizeCoupon(s.coupon) || "",
      cep: s.cep || "",
      pix,
      recovery,
    };
  } catch {
    return { items: [], coupon: "", cep: "", pix: null, recovery: null };
  }
}

export function saveCart(state: CartState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked */
  }
}

export function getRecoveryVisitorId(): string {
  try {
    const existing = localStorage.getItem(VISITOR_KEY);
    if (existing && existing.length >= 6) return existing;
    const generated = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(VISITOR_KEY, generated);
    return generated;
  } catch {
    return `v_ephemeral_${Date.now().toString(36)}`;
  }
}

export function markPurchaseCompletedLocally(orderCode?: string) {
  try {
    localStorage.setItem(
      PURCHASED_KEY,
      JSON.stringify({ at: Date.now(), orderCode: orderCode || null }),
    );
  } catch {
    /* storage blocked */
  }
}

export function readTracking(): Record<string, string> {
  try {
    const q = new URLSearchParams(location.search);
    const keys = ["src", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
    const found = Object.fromEntries(keys.filter((k) => q.get(k)).map((k) => [k, (q.get(k) || "").slice(0, 200)]));
    if (Object.keys(found).length) sessionStorage.setItem(TRACKING_KEY, JSON.stringify(found));
    return JSON.parse(sessionStorage.getItem(TRACKING_KEY) || "{}");
  } catch {
    return {};
  }
}
