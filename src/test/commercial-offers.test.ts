import { describe, expect, it } from "vitest";
import { injectCommercialModules } from "@/lib/commercial-modules";
// @ts-expect-error plain browser module without type declarations
import { findKit, summarize, buildOrder } from "../../public/cart/cart-core.js";
import {
  COMBO_KITS,
  GIFT_KITS,
  buildCartWeightTiers,
  buildProgressiveTiers,
  evaluateCustomKit,
  getCartOffers,
  getRecommendations,
  priceBundle,
  // @ts-expect-error plain browser module without type declarations
} from "../../public/croca/commercial/offers-core.js";

describe("commercial offers — pricing parity with cart-core", () => {
  it("keeps 100% pricing parity with summarize() and buildOrder() across all 10 curated combos", () => {
    expect(COMBO_KITS.length).toBe(10);
    for (const combo of COMBO_KITS) {
      expect(combo.items.length).toBeGreaterThan(0);
      for (const item of combo.items) {
        expect(findKit(item.id)).not.toBeNull();
      }
      const p = priceBundle(combo.items);
      const s = summarize(combo.items, { coupon: "PRIMEIRA15", cep: "01310000" });
      const o = buildOrder(combo.items, { coupon: "PRIMEIRA15", cep: "01310000" });
      expect(p.subtotal).toBe(s.subtotal);
      expect(p.freeShipping).toBe(s.freeShipping);
      expect(p.totalWithCoupon).toBe(Math.round((s.subtotal - s.discount) * 100) / 100);
      if (p.packCount >= 3) {
        expect(p.freeShipping).toBe(true);
        expect(o.totals.shipping).toBe(0);
        expect(o.totals.total).toBe(Math.round(p.totalWithCoupon * 100));
      }
    }
  });

  it("validates all giftable kits against existing catalog SKUs and free shipping", () => {
    for (const gift of GIFT_KITS) {
      for (const item of gift.items) {
        expect(findKit(item.id)).not.toBeNull();
      }
      const p = priceBundle(gift.items);
      expect(p.packCount).toBeGreaterThanOrEqual(3);
      expect(p.freeShipping).toBe(true);
    }
  });

  it("computes accurate Hero 1, 2, and 3 pack progressive tiers", () => {
    const tiers = buildProgressiveTiers("croca-rubi");
    expect(tiers.map((t: { qty: number }) => t.qty)).toEqual([1, 2, 3]);
    expect(tiers[0].pricing.freeShipping).toBe(false);
    expect(tiers[1].pricing.freeShipping).toBe(false);
    expect(tiers[1].pricing.subtotal).toBe(71.78);
    expect(tiers[2].pricing.freeShipping).toBe(true);
    expect(tiers[2].pricing.subtotal).toBe(107.67);
    expect(tiers[2].pricing.totalWithCoupon).toBe(107.67);
  });

  it("computes post-add-to-cart weight upgrade tiers (250 g, 500 g, 1,25 kg, 2,5 kg)", () => {
    const weights = buildCartWeightTiers(1, "croca-leite");
    expect(weights.map((w: { weightLabel: string }) => w.weightLabel)).toEqual(["250 g", "500 g", "1,25 kg", "2,5 kg"]);
    expect(weights.map((w: { packs: number }) => w.packs)).toEqual([1, 2, 5, 10]);
    expect(weights[0].status).toBe("current");
    expect(weights[0].deltaPacks).toBe(0);
    expect(weights[1].status).toBe("upgrade");
    expect(weights[1].deltaPacks).toBe(1);
    expect(weights[2].deltaPacks).toBe(4);
    expect(weights[2].pricing.freeShipping).toBe(true);
    expect(weights[3].deltaPacks).toBe(9);
    expect(weights[3].pricing.subtotal).toBe(358.9);
  });
});

describe("custom kit builder", () => {
  it("tracks slot progress, completion, and free shipping accurately", () => {
    const partial = evaluateCustomKit({ "croca-leite": 1, "croca-rubi": 1 }, 3);
    expect(partial.selectedCount).toBe(2);
    expect(partial.remaining).toBe(1);
    expect(partial.isComplete).toBe(false);
    expect(partial.pricing.freeShipping).toBe(false);

    const complete = evaluateCustomKit({ "croca-leite": 1, "croca-rubi": 1, "croca-limao": 1 }, 3);
    expect(complete.selectedCount).toBe(3);
    expect(complete.remaining).toBe(0);
    expect(complete.isComplete).toBe(true);
    expect(complete.pricing.freeShipping).toBe(true);
    expect(complete.pricing.subtotal).toBe(107.67);
  });

  it("ignores unknown SKU IDs cleanly", () => {
    const res = evaluateCustomKit({ "sku-invalido": 3, "croca-70": 1 }, 3);
    expect(res.entries).toEqual([{ id: "croca-70", qty: 1 }]);
    expect(res.selectedCount).toBe(1);
  });
});

describe("recommendations & cart add-on offers", () => {
  it("returns 3 curated pairings excluding the currently selected flavor and deprioritizing cart items", () => {
    const recs = getRecommendations("croca-leite", [{ id: "croca-rubi", qty: 1 }], 3);
    expect(recs).toHaveLength(3);
    expect(recs.some((r: { kit: { id: string } }) => r.kit.id === "croca-leite")).toBe(false);
    expect(recs[0].inCart).toBe(false);
    expect(recs[1].inCart).toBe(false);
  });

  it("adapts cart weight milestones and 250g/500g/1,25kg/2,5kg tiers across 1, 3, and 5+ packs", () => {
    const one = getCartOffers({ items: [{ id: "croca-leite", qty: 1 }], coupon: "PRIMEIRA15" });
    expect(one.milestoneLevel).toBe(1);
    expect(one.currentGrams).toBe(250);
    expect(one.packsToFreeShipping).toBe(2);
    expect(one.weightTiers).toHaveLength(4);
    expect(one.suggestions).toHaveLength(2);
    expect(one.suggestions.every((s: { kit: { id: string } }) => s.kit.id !== "croca-leite")).toBe(true);

    const three = getCartOffers({ items: [{ id: "croca-leite", qty: 3 }], coupon: "PRIMEIRA15" });
    expect(three.milestoneLevel).toBe(2);
    expect(three.currentGrams).toBe(750);
    expect(three.packsToFreeShipping).toBe(0);
    expect(three.weightTiers[0].status).toBe("reached");
    expect(three.weightTiers[1].status).toBe("reached");
    expect(three.weightTiers[2].status).toBe("upgrade");
    expect(three.weightTiers[2].deltaPacks).toBe(2);

    const five = getCartOffers({ items: [{ id: "croca-leite", qty: 5 }], coupon: "PRIMEIRA15" });
    expect(five.milestoneLevel).toBe(3);
    expect(five.weightTiers[2].status).toBe("current");
    expect(five.weightTiers[3].deltaPacks).toBe(5);
  });
});

describe("isolated HTML injector", () => {
  it("injects stylesheet and module script before </body> idempotently without modifying existing content", () => {
    const html = '<html><body><main>Original</main><script type="module" src="/cart/ps-cart.js"></script></body></html>';
    const injected = injectCommercialModules(html);
    expect(injected).toContain('<link rel="stylesheet" href="/croca/commercial/commercial.css">');
    expect(injected).toContain('<script type="module" src="/croca/commercial/index.js"></script>');
    expect(injected).toContain("<main>Original</main>");
    expect(injected).toContain("/cart/ps-cart.js");
    expect(injectCommercialModules(injected)).toBe(injected);
  });
});

describe("mobile CRO storefront & lean cart drawer", () => {
  it("renders transparent pricing, honest comparison heading, company channels, aligned Pix/Card/Correios copy, always-visible mobile buybar, and no unverified ratings", async () => {
    const mod = await import("@/site/index.html?raw");
    const html = mod.default;

    expect(html).not.toContain("data-pack-picker");
    expect(html).not.toContain("Quantos pacotes");
    expect(html).not.toContain("1.280");
    expect(html).not.toContain("aggregateRating");
    expect(html).not.toContain("Economize R$ 26,57");
    expect(html).not.toContain("46%");
    expect(html).toContain('id="transparencia"');
    expect(html).toContain("Por que o Crocá é <em>diferente</em> do morango fresco com chocolate?");
    expect(html).toContain("Correios Grátis");
    expect(html).toContain("5x");
    expect(html).not.toContain("PRIMEIRA15");
    expect(html).toContain("Mesmo preço no Pix e no cartão");
    expect(html).toContain("ANDALUZ COMÉRCIO DE ALIMENTOS LTDA");
    expect(html).toContain("48.277.183/0001-13");
    expect(html).toContain("vendas@croca.shop");
    expect(html).toContain("contato@croca.shop");
    expect(html).toContain("(11) 91578-7024");
    expect(html).toContain("(11) 3271-5444");
    expect(html).toContain("R. Visconde de Parnaíba, 79");
    expect(html).toContain('class="buybar is-visible"');
    expect(html).not.toContain("data-cookie");
    expect(html).not.toContain("No momento, aceitamos Pix");
  });
});
