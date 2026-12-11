// Pure state machine for the 8-cycle Crocá Smart Exit & Recovery engine (no DOM).
// Shared by the storefront runtime (recovery-engine.js) and automated tests.

export const SUPPRESSED_PREFIXES = ["/checkout", "/admin", "/entrar", "/criar-conta"];
export const DEFAULT_FLAVOR_ID = "croca-leite";

export function isSuppressedPath(pathname) {
  const clean = String(pathname || "/").toLowerCase();
  return SUPPRESSED_PREFIXES.some((prefix) => clean === prefix || clean.startsWith(prefix + "/"));
}

export function getCalendarDayKey(timestampMs) {
  const d = new Date(timestampMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function createEmptyHistory(now = Date.now()) {
  const today = getCalendarDayKey(now);
  return {
    firstVisitDay: today,
    lastVisitDay: today,
    visitCount: 1,
    hasPurchased: false,
    abandonedCartAt: null,
    lastFlavorId: DEFAULT_FLAVOR_ID,
    shownTimestampsByCampaign: {},
    priorOffersSeenCount: 0,
  };
}

export function createEmptySession() {
  return {
    sessionOffersShown: 0,
    lastOfferAt: 0,
    shownCampaignIds: [],
    viewedProduct: false,
    cartClosedWithoutCheckout: false,
    startedAt: Date.now(),
  };
}

function countShownLast24h(timestamps, now) {
  if (!Array.isArray(timestamps)) return 0;
  const cutoff = now - 24 * 60 * 60 * 1000;
  return timestamps.filter((ts) => typeof ts === "number" && ts >= cutoff).length;
}

/**
 * Evaluates all 8 recovery campaigns against the visitor's real-time context, history,
 * session frequency cap, cooldown, control group, and post-purchase safeguards.
 * Never returns a campaign on /checkout, /admin, after purchase, or for control-group visitors.
 */
export function selectEligibleCampaign(trigger, context, config, history, session, now = Date.now()) {
  if (!config || !Array.isArray(config.campaigns)) return null;
  if (isSuppressedPath(context.pathname)) return null;
  if (history && history.hasPurchased) return null;
  if (config.group === "control") return null;

  const sessionMax = Math.max(1, Number(config.sessionMaxOffers || 2));
  const cooldownMs = Math.max(10, Number(config.minCooldownSeconds || 45)) * 1000;
  const sessionShown = Number(session?.sessionOffersShown || 0);
  const lastOfferAt = Number(session?.lastOfferAt || 0);
  const shownInSession = new Set(Array.isArray(session?.shownCampaignIds) ? session.shownCampaignIds : []);

  if (sessionShown >= sessionMax) return null;
  if (lastOfferAt > 0 && now - lastOfferAt < cooldownMs) return null;

  const cartCount = Math.max(0, Number(context.cartCount || 0));
  const viewedProduct = Boolean(context.viewedProduct || session?.viewedProduct);
  const isReturningCart = Boolean(history?.abandonedCartAt && cartCount > 0);
  const today = getCalendarDayKey(now);
  const isNextDayReturn = Boolean(history?.firstVisitDay && history.firstVisitDay !== today);
  const priorOffersSeen = Number(history?.priorOffersSeenCount || 0);
  const visitCount = Number(history?.visitCount || 1);
  const hasAovKits = Array.isArray(config.aovKits) && config.aovKits.some((k) => k && k.inStock);

  const candidates = config.campaigns.filter((c) => {
    if (!c || !c.enabled) return false;
    if (shownInSession.has(c.id)) return false;

    const shown24h = countShownLast24h(history?.shownTimestampsByCampaign?.[c.id], now);
    if (shown24h >= Number(c.maxPerVisitorPerDay || 1)) return false;

    if (cartCount < Number(c.minCartItems || 0)) return false;
    if (c.maxCartItems !== null && c.maxCartItems !== undefined && cartCount > Number(c.maxCartItems)) {
      return false;
    }

    switch (c.id) {
      case "cycle-01-first-exit":
        return trigger === "exit_intent" && cartCount === 0 && !viewedProduct;

      case "cycle-02-indecision":
        return trigger === "indecision_40s" && cartCount === 0;

      case "cycle-03-product-abandon":
        return (trigger === "exit_intent" || trigger === "product_abandon") && cartCount === 0 && viewedProduct;

      case "cycle-04-cart-abandon":
        return (trigger === "exit_intent" || trigger === "cart_abandon") && cartCount >= 1;

      case "cycle-05-cart-return":
        return trigger === "cart_return" && isReturningCart && cartCount >= 1;

      case "cycle-06-aov-upsell":
        return (trigger === "single_pack_cart" || trigger === "cart_abandon") && cartCount === 1 && hasAovKits;

      case "cycle-07-last-chance":
        return (
          (trigger === "last_chance_return" || trigger === "exit_intent") &&
          (visitCount >= 2 || priorOffersSeen >= 1) &&
          !history?.hasPurchased
        );

      case "cycle-08-returning-day":
        return trigger === "returning_next_day" && isNextDayReturn && !history?.hasPurchased;

      default:
        return false;
    }
  });

  if (!candidates.length) return null;

  // Higher priority wins; if tied, prefer more specific cycle number.
  candidates.sort((a, b) => (b.priority || 0) - (a.priority || 0) || (b.cycleNumber || 0) - (a.cycleNumber || 0));
  return candidates[0];
}

export function recordCampaignShownInMemory(campaignId, history, session, now = Date.now()) {
  const prevMap = history.shownTimestampsByCampaign || {};
  const list = Array.isArray(prevMap[campaignId]) ? prevMap[campaignId] : [];
  const cutoff = now - 48 * 60 * 60 * 1000;
  const pruned = list.filter((ts) => typeof ts === "number" && ts >= cutoff);
  pruned.push(now);

  const nextHistory = {
    ...history,
    shownTimestampsByCampaign: { ...prevMap, [campaignId]: pruned },
    priorOffersSeenCount: Number(history.priorOffersSeenCount || 0) + 1,
  };
  const nextSession = {
    ...session,
    sessionOffersShown: Number(session.sessionOffersShown || 0) + 1,
    lastOfferAt: now,
    shownCampaignIds: [...new Set([...(session.shownCampaignIds || []), campaignId])],
  };
  return { history: nextHistory, session: nextSession };
}

/**
 * Prepares the persisted ps-cart-v1 state for 1-click direct checkout:
 * - Preserves existing flavors/quantities, or applies selected 2/3-pack AOV kit, or adds active flavor.
 * - Clears any manual coupon so discounts NEVER accumulate.
 * - Stores the server-issued recovery promo token + campaign attribution.
 */
export function prepareDirectCheckoutCart(currentCart, selectedFlavorId, offerResponse, chosenKitItems = null) {
  const base = currentCart && typeof currentCart === "object" ? currentCart : {};
  let nextItems = Array.isArray(base.items) ? base.items.map((i) => ({ id: i.id, qty: i.qty })) : [];

  if (Array.isArray(chosenKitItems) && chosenKitItems.length > 0) {
    nextItems = chosenKitItems.map((i) => ({ id: i.id, qty: Math.max(1, Number(i.qty || 1)) }));
  } else if (nextItems.length === 0) {
    const flavor = selectedFlavorId || DEFAULT_FLAVOR_ID;
    nextItems = [{ id: flavor, qty: 1 }];
  }

  return {
    items: nextItems,
    coupon: null,
    cep: typeof base.cep === "string" ? base.cep : "",
    pix: null,
    recovery: {
      token: String(offerResponse.token || ""),
      tokenId: String(offerResponse.tokenId || ""),
      code: String(offerResponse.code || ""),
      campaignId: String(offerResponse.campaignId || ""),
      discountPct: Number(offerResponse.discountPct || 0),
      expiresAt: Number(offerResponse.expiresAt || Date.now() + 30 * 60 * 1000),
      label: String(offerResponse.label || ""),
    },
  };
}
