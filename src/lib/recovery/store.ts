import {
  DEFAULT_RECOVERY_CAMPAIGNS,
  DEFAULT_RECOVERY_SETTINGS,
  assignVisitorGroup,
  enforceMarginGuardrail,
  findCatalogItem,
  round2,
} from "./campaigns";
import { hmacSha256Hex, randomHex, readEnv, timingSafeEqualStrings } from "./edge-crypto";
import type {
  AdminAuthRecord,
  AttributedOrderRecord,
  IssuedPromoToken,
  RecoveryCampaign,
  RecoveryCycleId,
  RecoveryEventName,
  RecoveryEventRecord,
  RecoverySettings,
  RecoveryStoreData,
} from "./types";

const MAX_TOKENS = 4000;
const MAX_EVENTS = 15000;
const MAX_ORDERS = 4000;

// Lazily initialized per-isolate fallback HMAC secret (never calls RNG in global scope,
// which Cloudflare Workers forbids during module evaluation).
let ephemeralTokenSecret: string | null = null;

function getSigningSecret(): string {
  const fromEnv = readEnv("RECOVERY_TOKEN_SECRET")?.trim();
  if (fromEnv && fromEnv.length >= 16) return fromEnv;
  if (!ephemeralTokenSecret) {
    ephemeralTokenSecret = randomHex(32);
  }
  return ephemeralTokenSecret;
}

function cloneDefaults(): RecoveryStoreData {
  return {
    version: 1,
    campaigns: DEFAULT_RECOVERY_CAMPAIGNS.map((c) => ({ ...c })),
    settings: { ...DEFAULT_RECOVERY_SETTINGS },
    tokens: [],
    events: [],
    orders: [],
    adminAuth: null,
  };
}

let memoryStore: RecoveryStoreData | null = null;

function loadStore(): RecoveryStoreData {
  if (!memoryStore) {
    memoryStore = cloneDefaults();
  }
  return memoryStore;
}

function persistStore(_store: RecoveryStoreData): void {
  // Pure in-memory edge-compatible store (safe on Cloudflare Workers & Node.js).
}

export function resetRecoveryStoreForTests(): void {
  memoryStore = cloneDefaults();
}

export function getStoreSnapshot(): RecoveryStoreData {
  return loadStore();
}

export function getCampaigns(): RecoveryCampaign[] {
  return loadStore().campaigns;
}

export function getSettings(): RecoverySettings {
  return loadStore().settings;
}

export function getAdminAuthRecord(): AdminAuthRecord | null {
  return loadStore().adminAuth;
}

export function setAdminAuthRecord(record: AdminAuthRecord): void {
  const store = loadStore();
  store.adminAuth = record;
  persistStore(store);
}

export function updateCampaign(
  id: RecoveryCycleId,
  patch: Partial<
    Pick<
      RecoveryCampaign,
      | "enabled"
      | "discountPct"
      | "headline"
      | "subheadline"
      | "body"
      | "ctaLabel"
      | "dismissLabel"
      | "badgeText"
      | "ttlMinutes"
      | "maxPerVisitorPerDay"
      | "delaySeconds"
    >
  >,
): RecoveryCampaign | null {
  const store = loadStore();
  const idx = store.campaigns.findIndex((c) => c.id === id);
  if (idx === -1) return null;
  const current = store.campaigns[idx];
  if (!current) return null;
  const updated: RecoveryCampaign = {
    ...current,
    ...patch,
    discountPct:
      patch.discountPct !== undefined
        ? round2(Math.max(0, Math.min(store.settings.maxDiscountPct, patch.discountPct)))
        : current.discountPct,
    ttlMinutes:
      patch.ttlMinutes !== undefined ? Math.max(5, Math.min(1440, Math.round(patch.ttlMinutes))) : current.ttlMinutes,
    maxPerVisitorPerDay:
      patch.maxPerVisitorPerDay !== undefined
        ? Math.max(1, Math.min(5, Math.round(patch.maxPerVisitorPerDay)))
        : current.maxPerVisitorPerDay,
    delaySeconds:
      patch.delaySeconds !== undefined ? Math.max(0, Math.min(300, Math.round(patch.delaySeconds))) : current.delaySeconds,
  };
  store.campaigns[idx] = updated;
  persistStore(store);
  return updated;
}

export function updateSettings(patch: Partial<RecoverySettings>): RecoverySettings {
  const store = loadStore();
  const next: RecoverySettings = {
    unitCostBrl:
      patch.unitCostBrl !== undefined ? round2(Math.max(1, Math.min(200, patch.unitCostBrl))) : store.settings.unitCostBrl,
    minMarginPct:
      patch.minMarginPct !== undefined ? round2(Math.max(5, Math.min(85, patch.minMarginPct))) : store.settings.minMarginPct,
    maxDiscountPct:
      patch.maxDiscountPct !== undefined
        ? round2(Math.max(1, Math.min(50, patch.maxDiscountPct)))
        : store.settings.maxDiscountPct,
    controlGroupPct:
      patch.controlGroupPct !== undefined
        ? round2(Math.max(0, Math.min(50, patch.controlGroupPct)))
        : store.settings.controlGroupPct,
    sessionMaxOffers:
      patch.sessionMaxOffers !== undefined
        ? Math.max(1, Math.min(5, Math.round(patch.sessionMaxOffers)))
        : store.settings.sessionMaxOffers,
    minCooldownSeconds:
      patch.minCooldownSeconds !== undefined
        ? Math.max(10, Math.min(600, Math.round(patch.minCooldownSeconds)))
        : store.settings.minCooldownSeconds,
    enableMobileTriggers:
      patch.enableMobileTriggers !== undefined ? patch.enableMobileTriggers : store.settings.enableMobileTriggers,
  };
  store.settings = next;
  // Clamp existing campaigns if maxDiscountPct was lowered.
  store.campaigns = store.campaigns.map((c) => ({
    ...c,
    discountPct: Math.min(c.discountPct, next.maxDiscountPct),
  }));
  persistStore(store);
  return next;
}

function signTokenPayload(id: string, visitorId: string, campaignId: string, expiresAt: number): string {
  return hmacSha256Hex(getSigningSecret(), `${id}|${visitorId}|${campaignId}|${expiresAt}`).slice(0, 32);
}

export function issueRecoveryPromoToken(params: {
  visitorId: string;
  campaignId: RecoveryCycleId;
  items: { id: string; qty: number }[];
  requestedDiscountPct?: number;
  now?: number;
}): { ok: true; promo: IssuedPromoToken; campaign: RecoveryCampaign } | { ok: false; reason: string } {
  const store = loadStore();
  const now = params.now ?? Date.now();
  const campaign = store.campaigns.find((c) => c.id === params.campaignId);
  if (!campaign) return { ok: false, reason: "campaign_not_found" };
  if (!campaign.enabled) return { ok: false, reason: "campaign_disabled" };

  // Reuse an active, unused token for the same visitor + campaign so rapid double clicks don't duplicate tokens.
  const existingActive = store.tokens.find(
    (t) =>
      t.visitorId === params.visitorId &&
      t.campaignId === params.campaignId &&
      !t.used &&
      t.expiresAt > now,
  );
  if (existingActive) {
    const requested = params.requestedDiscountPct ?? campaign.discountPct;
    const { effectiveDiscountPct, cappedByMargin } = enforceMarginGuardrail(
      requested,
      params.items,
      store.settings,
    );
    // If requested discount changed (e.g., upgraded to 3-pack kit on Cycle 06), update safely within margin.
    if (effectiveDiscountPct !== existingActive.discountPct && effectiveDiscountPct > 0) {
      existingActive.discountPct = effectiveDiscountPct;
      existingActive.requestedDiscountPct = requested;
      existingActive.cappedByMargin = cappedByMargin;
      persistStore(store);
    }
    return { ok: true, promo: existingActive, campaign };
  }

  // Enforce per-visitor daily frequency limit per campaign on issued tokens.
  const dayStart = now - 24 * 60 * 60 * 1000;
  const issuedLast24h = store.tokens.filter(
    (t) => t.visitorId === params.visitorId && t.campaignId === params.campaignId && t.createdAt >= dayStart,
  ).length;
  if (issuedLast24h >= campaign.maxPerVisitorPerDay) {
    return { ok: false, reason: "frequency_cap_reached" };
  }

  const requested = params.requestedDiscountPct ?? campaign.discountPct;
  const { effectiveDiscountPct, cappedByMargin } = enforceMarginGuardrail(
    requested,
    params.items,
    store.settings,
  );
  if (effectiveDiscountPct <= 0) {
    return { ok: false, reason: "margin_guardrail_exceeded" };
  }

  const id = `rt_${randomHex(6)}`;
  const shortTag = randomHex(2).toUpperCase();
  const code = `CROCA-C${campaign.cycleNumber}-${shortTag}`;
  const expiresAt = now + campaign.ttlMinutes * 60 * 1000;
  const sig = signTokenPayload(id, params.visitorId, campaign.id, expiresAt);
  const token = `${id}.${sig}`;

  const promo: IssuedPromoToken = {
    id,
    code,
    token,
    campaignId: campaign.id,
    visitorId: params.visitorId,
    discountPct: effectiveDiscountPct,
    requestedDiscountPct: requested,
    cappedByMargin,
    createdAt: now,
    expiresAt,
    used: false,
    usedAt: null,
    orderId: null,
    transactionId: null,
  };

  store.tokens.push(promo);
  if (store.tokens.length > MAX_TOKENS) {
    store.tokens = store.tokens.slice(-MAX_TOKENS);
  }
  persistStore(store);

  return { ok: true, promo, campaign };
}

export type TokenValidationResult =
  | {
      valid: true;
      promo: IssuedPromoToken;
      campaign: RecoveryCampaign;
      discountPct: number;
      discountCents: number;
      subtotalCents: number;
      cappedByMargin: boolean;
    }
  | { valid: false; reason: string };

export function validateRecoveryToken(params: {
  token: string;
  items: { id: string; qty: number }[];
  method?: "pix" | "card";
  now?: number;
}): TokenValidationResult {
  const store = loadStore();
  const now = params.now ?? Date.now();
  const rawToken = String(params.token || "").trim();
  const dotIdx = rawToken.indexOf(".");
  if (dotIdx <= 0) return { valid: false, reason: "invalid_format" };

  const id = rawToken.slice(0, dotIdx);
  const sig = rawToken.slice(dotIdx + 1);
  const promo = store.tokens.find((t) => t.id === id);
  if (!promo) return { valid: false, reason: "token_not_found" };

  const expectedSig = signTokenPayload(promo.id, promo.visitorId, promo.campaignId, promo.expiresAt);
  if (!timingSafeEqualStrings(sig, expectedSig)) {
    return { valid: false, reason: "invalid_signature" };
  }

  if (promo.used) return { valid: false, reason: "token_already_used" };
  if (promo.expiresAt <= now) return { valid: false, reason: "token_expired" };

  const campaign = store.campaigns.find((c) => c.id === promo.campaignId);
  if (!campaign || !campaign.enabled) return { valid: false, reason: "campaign_disabled" };

  if (params.method === "card") {
    return { valid: false, reason: "pix_only_discount" };
  }

  // Re-validate margin guardrail dynamically against the actual cart items at checkout time.
  const { effectiveDiscountPct, cappedByMargin } = enforceMarginGuardrail(
    promo.discountPct,
    params.items,
    store.settings,
  );
  if (effectiveDiscountPct <= 0) {
    return { valid: false, reason: "margin_guardrail_exceeded" };
  }

  const subtotalBrl = params.items.reduce((sum, entry) => {
    const item = findCatalogItem(entry.id);
    if (!item || entry.qty <= 0) return sum;
    return sum + item.price * entry.qty;
  }, 0);
  const subtotalCents = Math.round(round2(subtotalBrl) * 100);
  if (subtotalCents <= 0) return { valid: false, reason: "empty_cart" };

  const discountCents = Math.round(subtotalCents * (effectiveDiscountPct / 100));
  return {
    valid: true,
    promo,
    campaign,
    discountPct: effectiveDiscountPct,
    discountCents,
    subtotalCents,
    cappedByMargin: cappedByMargin || promo.cappedByMargin,
  };
}

export function redeemRecoveryToken(
  tokenId: string,
  orderId: string,
  transactionId: string,
  now = Date.now(),
): boolean {
  const store = loadStore();
  const promo = store.tokens.find((t) => t.id === tokenId);
  if (!promo || promo.used) return false;
  promo.used = true;
  promo.usedAt = now;
  promo.orderId = orderId;
  promo.transactionId = transactionId;
  persistStore(store);
  return true;
}

export function recordRecoveryEvent(input: {
  event: RecoveryEventName;
  visitorId: string;
  sessionId: string;
  campaignId?: RecoveryCycleId | null;
  tokenId?: string | null;
  orderId?: string | null;
  transactionId?: string | null;
  cartValueBrl?: number;
  discountBrl?: number;
  itemCount?: number;
  device?: "mobile" | "desktop";
  path?: string;
  now?: number;
}): RecoveryEventRecord {
  const store = loadStore();
  const now = input.now ?? Date.now();
  const group = assignVisitorGroup(input.visitorId, store.settings.controlGroupPct);

  // Deduplicate purchase_completed for the same transactionId to guarantee accurate attribution.
  if (input.event === "purchase_completed" && input.transactionId) {
    const dup = store.events.find(
      (e) => e.event === "purchase_completed" && e.transactionId === input.transactionId,
    );
    if (dup) return dup;
  }

  const record: RecoveryEventRecord = {
    id: `ev_${randomHex(6)}`,
    event: input.event,
    visitorId: input.visitorId,
    sessionId: input.sessionId,
    group,
    campaignId: input.campaignId ?? null,
    tokenId: input.tokenId ?? null,
    orderId: input.orderId ?? null,
    transactionId: input.transactionId ?? null,
    cartValueBrl: round2(Math.max(0, input.cartValueBrl ?? 0)),
    discountBrl: round2(Math.max(0, input.discountBrl ?? 0)),
    itemCount: Math.max(0, Math.round(input.itemCount ?? 0)),
    device: input.device === "mobile" ? "mobile" : "desktop",
    path: String(input.path || "/").slice(0, 120),
    createdAt: now,
  };

  store.events.push(record);
  if (store.events.length > MAX_EVENTS) {
    store.events = store.events.slice(-MAX_EVENTS);
  }
  persistStore(store);
  return record;
}

export function recordAttributedOrder(input: {
  orderId: string;
  transactionId: string;
  visitorId: string;
  campaignId: RecoveryCycleId | null;
  tokenId: string | null;
  promoCode: string | null;
  method: "pix" | "card";
  status: "PENDING" | "PAID" | "CANCELLED" | "FAILED";
  grossBrl: number;
  discountBrl: number;
  shippingBrl: number;
  netBrl: number;
  itemCount: number;
  now?: number;
}): AttributedOrderRecord {
  const store = loadStore();
  const now = input.now ?? Date.now();
  const group = assignVisitorGroup(input.visitorId, store.settings.controlGroupPct);
  const existing = store.orders.find((o) => o.transactionId === input.transactionId);
  if (existing) {
    existing.status = input.status;
    if (input.status === "PAID" && existing.paidAt === null) {
      existing.paidAt = now;
    }
    persistStore(store);
    return existing;
  }

  const record: AttributedOrderRecord = {
    orderId: input.orderId,
    transactionId: input.transactionId,
    visitorId: input.visitorId,
    group,
    campaignId: input.campaignId,
    tokenId: input.tokenId,
    promoCode: input.promoCode,
    method: input.method,
    status: input.status,
    grossBrl: round2(Math.max(0, input.grossBrl)),
    discountBrl: round2(Math.max(0, input.discountBrl)),
    shippingBrl: round2(Math.max(0, input.shippingBrl)),
    netBrl: round2(Math.max(0, input.netBrl)),
    itemCount: Math.max(1, Math.round(input.itemCount)),
    cogsBrl: round2(store.settings.unitCostBrl * Math.max(1, Math.round(input.itemCount))),
    createdAt: now,
    paidAt: input.status === "PAID" ? now : null,
  };

  store.orders.push(record);
  if (store.orders.length > MAX_ORDERS) {
    store.orders = store.orders.slice(-MAX_ORDERS);
  }

  if (input.status === "PAID") {
    recordRecoveryEvent({
      event: "purchase_completed",
      visitorId: input.visitorId,
      sessionId: `tx_${input.transactionId}`,
      campaignId: input.campaignId,
      tokenId: input.tokenId,
      orderId: input.orderId,
      transactionId: input.transactionId,
      cartValueBrl: input.netBrl,
      discountBrl: input.discountBrl,
      itemCount: input.itemCount,
      path: "/checkout",
      now,
    });
  } else {
    persistStore(store);
  }

  return record;
}

export function markAttributedOrderStatus(
  transactionId: string,
  status: "PENDING" | "PAID" | "CANCELLED" | "FAILED",
  now = Date.now(),
): AttributedOrderRecord | null {
  const store = loadStore();
  const order = store.orders.find((o) => o.transactionId === transactionId);
  if (!order) return null;

  const wasPaid = order.status === "PAID";
  order.status = status;
  if (status === "PAID" && order.paidAt === null) {
    order.paidAt = now;
  }

  if (status === "PAID" && !wasPaid) {
    recordRecoveryEvent({
      event: "purchase_completed",
      visitorId: order.visitorId,
      sessionId: `tx_${order.transactionId}`,
      campaignId: order.campaignId,
      tokenId: order.tokenId,
      orderId: order.orderId,
      transactionId: order.transactionId,
      cartValueBrl: order.netBrl,
      discountBrl: order.discountBrl,
      itemCount: order.itemCount,
      path: "/checkout",
      now,
    });
  } else {
    persistStore(store);
  }

  return order;
}
