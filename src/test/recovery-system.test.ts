import { beforeEach, describe, expect, it } from "vitest";
import { computeRecoveryDashboardSummary } from "@/lib/recovery/analytics";
import {
  claimInitialAdminPassword,
  clearAdminSessionsForTests,
  getAdminAuthMode,
  verifyAdminPassword,
  verifyAdminRequest,
} from "@/lib/recovery/auth";
import {
  DEFAULT_RECOVERY_CAMPAIGNS,
  DEFAULT_RECOVERY_SETTINGS,
  assignVisitorGroup,
  buildAovKitOptions,
  computeMaxAllowedDiscountPct,
  enforceMarginGuardrail,
} from "@/lib/recovery/campaigns";
import {
  getCampaigns,
  getSettings,
  getStoreSnapshot,
  issueRecoveryPromoToken,
  markAttributedOrderStatus,
  recordAttributedOrder,
  recordRecoveryEvent,
  redeemRecoveryToken,
  resetRecoveryStoreForTests,
  updateSettings,
  validateRecoveryToken,
} from "@/lib/recovery/store";
import {
  createEmptyHistory,
  createEmptySession,
  isSuppressedPath,
  prepareDirectCheckoutCart,
  recordCampaignShownInMemory,
  selectEligibleCampaign,
  // @ts-expect-error plain browser module without type declarations
} from "../../public/croca/recovery/recovery-core.js";

describe("Smart Exit & Recovery — 8-Cycle Trigger Engine & Protections", () => {
  const baseConfig = {
    group: "treatment",
    sessionMaxOffers: 2,
    minCooldownSeconds: 45,
    enableMobileTriggers: true,
    campaigns: DEFAULT_RECOVERY_CAMPAIGNS,
    aovKits: buildAovKitOptions("croca-leite", DEFAULT_RECOVERY_SETTINGS, 8),
  };

  it("triggers all 8 independent cycles under their exact behavioral conditions", () => {
    const now = Date.UTC(2026, 10, 29, 15, 0, 0);

    // Cycle 01: First exit intent with empty cart and no deep product interaction
    const c1 = selectEligibleCampaign(
      "exit_intent",
      { pathname: "/", cartCount: 0, viewedProduct: false },
      baseConfig,
      createEmptyHistory(now),
      createEmptySession(),
      now,
    );
    expect(c1?.id).toBe("cycle-01-first-exit");

    // Cycle 02: Indecision after 40s without adding to cart
    const c2 = selectEligibleCampaign(
      "indecision_40s",
      { pathname: "/", cartCount: 0, viewedProduct: false },
      baseConfig,
      createEmptyHistory(now),
      createEmptySession(),
      now,
    );
    expect(c2?.id).toBe("cycle-02-indecision");

    // Cycle 03: Product interaction then attempts to leave
    const c3 = selectEligibleCampaign(
      "exit_intent",
      { pathname: "/", cartCount: 0, viewedProduct: true },
      baseConfig,
      createEmptyHistory(now),
      createEmptySession(),
      now,
    );
    expect(c3?.id).toBe("cycle-03-product-abandon");

    // Cycle 04: Cart with 2+ items and attempts to leave
    const c4 = selectEligibleCampaign(
      "cart_abandon",
      { pathname: "/", cartCount: 2, viewedProduct: true },
      baseConfig,
      createEmptyHistory(now),
      createEmptySession(),
      now,
    );
    expect(c4?.id).toBe("cycle-04-cart-abandon");

    // Cycle 05: Returning visitor with previously abandoned cart
    const h5 = { ...createEmptyHistory(now), abandonedCartAt: now - 3600_000 };
    const c5 = selectEligibleCampaign(
      "cart_return",
      { pathname: "/", cartCount: 2, viewedProduct: true },
      baseConfig,
      h5,
      createEmptySession(),
      now,
    );
    expect(c5?.id).toBe("cycle-05-cart-return");

    // Cycle 06: Cart with exactly 1 single 250g pack triggers progressive kit upsell
    const c6 = selectEligibleCampaign(
      "single_pack_cart",
      { pathname: "/", cartCount: 1, viewedProduct: true },
      baseConfig,
      createEmptyHistory(now),
      createEmptySession(),
      now,
    );
    expect(c6?.id).toBe("cycle-06-aov-upsell");

    // Cycle 07: Last chance recovery on repeat visit after seeing prior offer without buying
    const h7 = { ...createEmptyHistory(now), visitCount: 2, priorOffersSeenCount: 1 };
    const c7 = selectEligibleCampaign(
      "last_chance_return",
      { pathname: "/", cartCount: 1, viewedProduct: true },
      baseConfig,
      h7,
      createEmptySession(),
      now,
    );
    expect(c7?.id).toBe("cycle-07-last-chance");

    // Cycle 08: Returning visitor on a subsequent calendar day without purchase
    const yesterday = now - 26 * 60 * 60 * 1000;
    const h8 = { ...createEmptyHistory(yesterday), visitCount: 2 };
    const c8 = selectEligibleCampaign(
      "returning_next_day",
      { pathname: "/", cartCount: 0, viewedProduct: false },
      baseConfig,
      h8,
      createEmptySession(),
      now,
    );
    expect(c8?.id).toBe("cycle-08-returning-day");
  });

  it("never triggers on /checkout, /admin/*, after completed purchase, or for control-group visitors", () => {
    const now = Date.now();
    expect(isSuppressedPath("/checkout")).toBe(true);
    expect(isSuppressedPath("/admin/recuperacao")).toBe(true);
    expect(isSuppressedPath("/")).toBe(false);

    // Checkout path suppressed
    expect(
      selectEligibleCampaign(
        "exit_intent",
        { pathname: "/checkout", cartCount: 1, viewedProduct: true },
        baseConfig,
        createEmptyHistory(now),
        createEmptySession(),
        now,
      ),
    ).toBeNull();

    // Post-purchase suppressed
    const purchasedHistory = { ...createEmptyHistory(now), hasPurchased: true };
    expect(
      selectEligibleCampaign(
        "exit_intent",
        { pathname: "/", cartCount: 0, viewedProduct: false },
        baseConfig,
        purchasedHistory,
        createEmptySession(),
        now,
      ),
    ).toBeNull();

    // Control group suppressed
    expect(
      selectEligibleCampaign(
        "exit_intent",
        { pathname: "/", cartCount: 0, viewedProduct: false },
        { ...baseConfig, group: "control" },
        createEmptyHistory(now),
        createEmptySession(),
        now,
      ),
    ).toBeNull();
  });

  it("enforces session frequency cap, cooldown, and prevents repeating the same cycle in one session", () => {
    const now = Date.UTC(2026, 10, 29, 16, 0, 0);
    let history = createEmptyHistory(now);
    let session = createEmptySession();

    const first = selectEligibleCampaign(
      "exit_intent",
      { pathname: "/", cartCount: 0, viewedProduct: false },
      baseConfig,
      history,
      session,
      now,
    );
    expect(first?.id).toBe("cycle-01-first-exit");

    const updated1 = recordCampaignShownInMemory(first.id, history, session, now);
    history = updated1.history;
    session = updated1.session;

    // Cooldown blocks immediate second trigger (only 10s later)
    expect(
      selectEligibleCampaign(
        "indecision_40s",
        { pathname: "/", cartCount: 0, viewedProduct: false },
        baseConfig,
        history,
        session,
        now + 10_000,
      ),
    ).toBeNull();

    // After cooldown, a different eligible cycle can show (2nd offer in session)
    const second = selectEligibleCampaign(
      "indecision_40s",
      { pathname: "/", cartCount: 0, viewedProduct: false },
      baseConfig,
      history,
      session,
      now + 60_000,
    );
    expect(second?.id).toBe("cycle-02-indecision");

    const updated2 = recordCampaignShownInMemory(second.id, history, session, now + 60_000);
    history = updated2.history;
    session = updated2.session;

    // Session max (2) reached — no 3rd modal in the same session even after cooldown
    expect(
      selectEligibleCampaign(
        "cart_abandon",
        { pathname: "/", cartCount: 2, viewedProduct: true },
        baseConfig,
        history,
        session,
        now + 180_000,
      ),
    ).toBeNull();
  });
});

describe("Smart Exit & Recovery — Server Discounts, Margin Guardrails, Anti-Abuse & AOV Kits", () => {
  beforeEach(() => {
    resetRecoveryStoreForTests();
    clearAdminSessionsForTests();
  });

  it("enforces minimum margin guardrail and prevents discounts that violate unit cost floor", () => {
    const strictSettings = { ...DEFAULT_RECOVERY_SETTINGS, unitCostBrl: 20, minMarginPct: 40, maxDiscountPct: 25 };
    // At R$ 35.89 with unit cost R$ 20 and min margin 40%, min net price = 20 / 0.6 = R$ 33.33 => max ~7.1% OFF
    const maxSafe = computeMaxAllowedDiscountPct([{ id: "croca-leite", qty: 1 }], strictSettings);
    expect(maxSafe).toBeGreaterThan(6.5);
    expect(maxSafe).toBeLessThanOrEqual(7.2);

    const guarded = enforceMarginGuardrail(15, [{ id: "croca-leite", qty: 1 }], strictSettings);
    expect(guarded.cappedByMargin).toBe(true);
    expect(guarded.effectiveDiscountPct).toBe(maxSafe);
  });

  it("issues signed, individualized single-use promo tokens and blocks tampering, expiration, and duplicate reuse", () => {
    const now = Date.UTC(2026, 10, 29, 12, 0, 0);
    const issued = issueRecoveryPromoToken({
      visitorId: "vis_test_1",
      campaignId: "cycle-04-cart-abandon",
      items: [{ id: "croca-rubi", qty: 2 }],
      now,
    });
    expect(issued.ok).toBe(true);
    if (!issued.ok) return;

    // Valid token validates cleanly on server
    const validRes = validateRecoveryToken({
      token: issued.promo.token,
      items: [{ id: "croca-rubi", qty: 2 }],
      method: "pix",
      now: now + 60_000,
    });
    expect(validRes.valid).toBe(true);
    if (validRes.valid) {
      expect(validRes.discountPct).toBe(8);
      expect(validRes.discountCents).toBe(Math.round(7178 * 0.08));
    }

    // Tampered signature is rejected
    const tampered = validateRecoveryToken({
      token: `${issued.promo.id}.00000000000000000000000000000000`,
      items: [{ id: "croca-rubi", qty: 2 }],
      method: "pix",
      now: now + 60_000,
    });
    expect(tampered.valid).toBe(false);

    // Expired token is rejected
    const expired = validateRecoveryToken({
      token: issued.promo.token,
      items: [{ id: "croca-rubi", qty: 2 }],
      method: "pix",
      now: issued.promo.expiresAt + 1000,
    });
    expect(expired.valid).toBe(false);
    if (!expired.valid) expect(expired.reason).toBe("token_expired");

    // Once redeemed on an order, duplicate reuse is blocked
    expect(redeemRecoveryToken(issued.promo.id, "PS12345", "tx_1", now + 120_000)).toBe(true);
    expect(redeemRecoveryToken(issued.promo.id, "PS99999", "tx_2", now + 125_000)).toBe(false);
    const reused = validateRecoveryToken({
      token: issued.promo.token,
      items: [{ id: "croca-rubi", qty: 2 }],
      method: "pix",
      now: now + 130_000,
    });
    expect(reused.valid).toBe(false);
    if (!reused.valid) expect(reused.reason).toBe("token_already_used");
  });

  it("prepares 1-click direct checkout preserving flavor, quantity, and non-stackable recovery token", () => {
    const existingCart = {
      items: [{ id: "croca-limao", qty: 2 }],
      coupon: "PRIMEIRA15",
      cep: "01310100",
      pix: null,
    };
    const offer = {
      token: "rt_abc.sig123",
      tokenId: "rt_abc",
      code: "CROCA-C4-AB12",
      campaignId: "cycle-04-cart-abandon",
      discountPct: 8,
      expiresAt: Date.now() + 1800_000,
      label: "Abandono do carrinho (8% OFF)",
    };

    const next = prepareDirectCheckoutCart(existingCart, "croca-leite", offer);
    expect(next.items).toEqual([{ id: "croca-limao", qty: 2 }]);
    expect(next.coupon).toBeNull(); // Never stacks with PRIMEIRA15
    expect(next.cep).toBe("01310100");
    expect(next.recovery?.token).toBe("rt_abc.sig123");
    expect(next.recovery?.campaignId).toBe("cycle-04-cart-abandon");
  });

  it("builds in-stock 2-pack and 3-pack AOV kits respecting real margin and excluding out-of-stock SKUs", () => {
    const limitedStock = new Set(["croca-leite", "croca-rubi", "croca-limao"]);
    const kits = buildAovKitOptions("croca-leite", DEFAULT_RECOVERY_SETTINGS, 8, limitedStock);
    expect(kits).toHaveLength(2);
    expect(kits[0]?.packs).toBe(2);
    expect(kits[0]?.totalGrams).toBe(500);
    expect(kits[1]?.packs).toBe(3);
    expect(kits[1]?.totalGrams).toBe(750);

    for (const kit of kits) {
      expect(kit.inStock).toBe(true);
      expect(kit.marginPct).toBeGreaterThanOrEqual(DEFAULT_RECOVERY_SETTINGS.minMarginPct);
      for (const item of kit.items) {
        expect(limitedStock.has(item.id)).toBe(true);
      }
    }
  });

  it("computes paid order attribution, acceptance rate, AOV, and control-group incremental lift accurately", () => {
    updateSettings({ controlGroupPct: 20 });
    const settings = getSettings();

    // Find deterministic treatment and control visitor IDs for the test
    let treatmentVisitor = "";
    let controlVisitor = "";
    for (let i = 0; i < 200 && (!treatmentVisitor || !controlVisitor); i++) {
      const id = `vis_exp_${i}`;
      const g = assignVisitorGroup(id, settings.controlGroupPct);
      if (g === "treatment" && !treatmentVisitor) treatmentVisitor = id;
      if (g === "control" && !controlVisitor) controlVisitor = id;
    }
    expect(treatmentVisitor).not.toBe("");
    expect(controlVisitor).not.toBe("");

    recordRecoveryEvent({
      event: "exit_intent_detected",
      visitorId: treatmentVisitor,
      sessionId: "s1",
      campaignId: "cycle-04-cart-abandon",
    });
    recordRecoveryEvent({
      event: "offer_impression",
      visitorId: treatmentVisitor,
      sessionId: "s1",
      campaignId: "cycle-04-cart-abandon",
    });
    recordRecoveryEvent({
      event: "offer_accepted",
      visitorId: treatmentVisitor,
      sessionId: "s1",
      campaignId: "cycle-04-cart-abandon",
    });
    recordRecoveryEvent({
      event: "checkout_started",
      visitorId: treatmentVisitor,
      sessionId: "s1",
      campaignId: "cycle-04-cart-abandon",
    });
    recordRecoveryEvent({
      event: "exit_intent_detected",
      visitorId: controlVisitor,
      sessionId: "s2",
    });

    recordAttributedOrder({
      orderId: "PS001",
      transactionId: "tx_paid_1",
      visitorId: treatmentVisitor,
      campaignId: "cycle-04-cart-abandon",
      tokenId: "rt_1",
      promoCode: "CROCA-C4-1234",
      method: "pix",
      status: "PENDING",
      grossBrl: 71.78,
      discountBrl: 5.74,
      shippingBrl: 0,
      netBrl: 66.04,
      itemCount: 2,
    });

    // Before payment confirmation, paid orders = 0
    const beforePaid = computeRecoveryDashboardSummary(
      getCampaigns(),
      getStoreSnapshot().events,
      getStoreSnapshot().orders,
      settings,
    );
    expect(beforePaid.paidOrders).toBe(0);

    // After VizzionPay confirms PAID status, order is attributed
    markAttributedOrderStatus("tx_paid_1", "PAID");
    const afterPaid = computeRecoveryDashboardSummary(
      getCampaigns(),
      getStoreSnapshot().events,
      getStoreSnapshot().orders,
      settings,
    );
    expect(afterPaid.paidOrders).toBe(1);
    expect(afterPaid.acceptanceRatePct).toBe(100);
    expect(afterPaid.recoveredRevenueBrl).toBe(66.04);
    expect(afterPaid.recoveredAovBrl).toBe(66.04);
    expect(afterPaid.controlComparison.treatmentPaidOrders).toBe(1);
    expect(afterPaid.controlComparison.controlPaidOrders).toBe(0);
    expect(afterPaid.controlComparison.incrementalLiftPct).toBe(100);
  });

  it("protects admin dashboard with one-time scrypt setup and Bearer session verification", () => {
    expect(getAdminAuthMode()).toBe("setup_required");
    const claimed = claimInitialAdminPassword("CrocaSegura2026!");
    expect(claimed.ok).toBe(true);
    if (!claimed.ok) return;

    // Second setup attempt is rejected with 409 Conflict
    const secondClaim = claimInitialAdminPassword("OutraSenha2026!");
    expect(secondClaim.ok).toBe(false);
    if (!secondClaim.ok) expect(secondClaim.status).toBe(409);

    // Wrong password rejected; right password accepted
    expect(verifyAdminPassword("senha-errada").ok).toBe(false);
    const login = verifyAdminPassword("CrocaSegura2026!");
    expect(login.ok).toBe(true);
    if (!login.ok) return;

    const authedReq = new Request("http://localhost:3000/api/admin/recovery/dashboard", {
      headers: { authorization: `Bearer ${login.token}` },
    });
    const unauthReq = new Request("http://localhost:3000/api/admin/recovery/dashboard");
    expect(verifyAdminRequest(authedReq)).toBe(true);
    expect(verifyAdminRequest(unauthReq)).toBe(false);
  });
});
