import { describe, expect, it } from "vitest";
// @ts-expect-error plain browser module without type declarations
import { addItem, setQty, summarize, normalizeCoupon, KITS, PRODUCT_NAME, FREE_SHIPPING_MIN } from "../../public/cart/cart-core.js";

describe("cart rules", () => {
  it("adding the same flavor twice increases its quantity", () => {
    const items = addItem(addItem([], "croca-leite"), "croca-leite");
    expect(items).toEqual([{ id: "croca-leite", qty: 2 }]);
  });

  it("adds several packs at once", () => {
    expect(addItem([], "croca-rubi", 3)).toEqual([{ id: "croca-rubi", qty: 3 }]);
  });

  it("every flavor costs R$35,89 for 250 g", () => {
    for (const k of KITS) expect(summarize([{ id: k.id, qty: 1 }]).subtotal).toBe(35.89);
  });

  it("preço único: PRIMEIRA15 não existe mais e não dá desconto", () => {
    expect(normalizeCoupon("primeira15")).toBe(null);
    const s = summarize([{ id: "croca-leite", qty: 1 }, { id: "croca-rubi", qty: 2 }], { coupon: "PRIMEIRA15" });
    expect(s.subtotal).toBe(107.67);
    expect(s.discount).toBe(0);
    expect(s.total).toBe(107.67);
  });

  it("2 pacotes are R$25,22 short of free shipping", () => {
    const s = summarize([{ id: "croca-leite", qty: 1 }, { id: "croca-branco", qty: 1 }]);
    expect(s.freeShipping).toBe(false);
    expect(s.remainingForFree).toBe(25.22);
  });

  it("free shipping threshold is R$97, reached with 3 pacotes", () => {
    expect(FREE_SHIPPING_MIN).toBe(97);
    const s = summarize([{ id: "croca-leite", qty: 1 }, { id: "croca-rubi", qty: 1 }, { id: "croca-limao", qty: 1 }]);
    expect(s.subtotal).toBe(107.67);
    expect(s.freeShipping).toBe(true);
    expect(s.shipping).toBe(0);
  });

  it("removing the last unit empties the cart", () => {
    expect(setQty([{ id: "croca-leite", qty: 1 }], "croca-leite", 0)).toEqual([]);
  });

  it("installments are up to 5x without interest", () => {
    expect(summarize([{ id: "croca-leite", qty: 1 }]).installment).toBe(7.18);
  });

  it("the 7 products are Crocá flavors with their own image", () => {
    expect(PRODUCT_NAME).toBe("Crocá");
    expect(KITS).toHaveLength(7);
    expect(KITS.map((k: { title: string }) => k.title)).toEqual([
      "Ao Leite", "Branco", "Rubi", "Limão Siciliano", "70% Cacau", "Preto Zero Açúcar & Vegano", "Branco Zero Açúcar & Vegano",
    ]);
    for (const k of KITS) expect(k.image).toMatch(/^\/croca\/embalagens\/.+\.webp$/);
  });
});

describe("checkout order", () => {
  it("prices in cents and total = products + shipping - discount", async () => {
    // @ts-expect-error plain browser module without type declarations
    const { buildOrder } = await import("../../public/cart/cart-core.js");
    const o = buildOrder([{ id: "croca-leite", qty: 1 }], { coupon: "PRIMEIRA15", cep: "01310000" }, "https://loja.com");
    expect(o.products[0]).toMatchObject({ code: "croca-leite", name: "Crocá (Ao Leite · 250 g)", unit_price: 3589, quantity: 1, image_url: "https://loja.com/croca/embalagens/leite.webp" });
    expect(o.totals).toMatchObject({ currency: "BRL", shipping: 990, discount: 0 });
    expect(o.totals.total).toBe(3589 + 990);
  });

  it("3 pacotes ship free, so the order is exactly R$107,67", async () => {
    // @ts-expect-error plain browser module without type declarations
    const { buildOrder } = await import("../../public/cart/cart-core.js");
    const o = buildOrder([{ id: "croca-70", qty: 3 }], { cep: "01310000" });
    expect(o.totals.shipping).toBe(0);
    expect(o.totals.total).toBe(10767);
  });

  it("accepts only valid CPFs and phones with DDD", async () => {
    // @ts-expect-error plain browser module without type declarations
    const { isValidCpf, isValidPhone } = await import("../../public/cart/cart-core.js");
    expect(isValidCpf("746.000.270-43")).toBe(true);
    expect(isValidCpf("111.111.111-11")).toBe(false);
    expect(isValidCpf("746.000.270-44")).toBe(false);
    expect(isValidPhone("(11) 99999-9999")).toBe(true);
    expect(isValidPhone("99999-9999")).toBe(false);
  });
});

describe("order bump", () => {
  it("adds +1 pacote Rubi at R$ 35,89, once per order", async () => {
    const s = summarize([{ id: "croca-leite", qty: 1 }, { id: "bump-1", qty: 3 }]);
    expect(s.subtotal).toBe(71.78);
  });
});

describe("checkout card full-price and official shipping options", () => {
  it("credit card charges the same price as Pix, with no coupon", async () => {
    // @ts-expect-error plain browser module without type declarations
    const { buildOrder } = await import("../../public/cart/cart-core.js");
    const items = [{ id: "croca-leite", qty: 1 }, { id: "croca-rubi", qty: 1 }];
    const cardSummary = summarize(items, { coupon: "PRIMEIRA15", cep: "01310100", method: "card", shippingMethod: "correios-gratis" });
    expect(cardSummary.subtotal).toBe(71.78); // 35.89 + 35.89, igual ao Pix
    expect(cardSummary.discount).toBe(0);
    expect(cardSummary.shipping).toBe(0);
    expect(cardSummary.total).toBe(71.78);

    const cardOrder = buildOrder(items, { coupon: "PRIMEIRA15", cep: "01310100", method: "card", shippingMethod: "sedex" });
    expect(cardOrder.products[0].unit_price).toBe(3589);
    expect(cardOrder.products[1].unit_price).toBe(3589);
    expect(cardOrder.totals.discount).toBe(0);
    expect(cardOrder.totals.shipping).toBe(2545);
    expect(cardOrder.totals.total).toBe(3589 + 3589 + 2545);
  });

  it("offers all 3 Correios/SEDEX shipping options with official logos even on free-shipping orders", async () => {
    // @ts-expect-error plain browser module without type declarations
    const { SHIPPING_METHODS, DISPATCH_ORIGIN } = await import("../../public/cart/cart-core.js");
    expect(DISPATCH_ORIGIN).toBe("São Paulo - SP");
    expect(SHIPPING_METHODS).toHaveLength(3);
    expect(SHIPPING_METHODS.map((m: { id: string; price: number; eta: string; logo: string }) => ({ id: m.id, price: m.price, eta: m.eta, logo: m.logo }))).toEqual([
      { id: "correios-gratis", price: 0, eta: "11 a 14 dias úteis", logo: "/croca/frete/correios-real.webp" },
      { id: "sedex", price: 25.45, eta: "9 a 12 dias úteis", logo: "/croca/frete/sedex-real.webp" },
      { id: "correios-expresso", price: 27.36, eta: "6 a 8 dias úteis", logo: "/croca/frete/correios-real.webp" },
    ]);

    // Even with 3 packs (freeShipping = true), choosing SEDEX or Correios Expresso adds its exact fee
    const threePacks = [{ id: "croca-leite", qty: 3 }];
    expect(summarize(threePacks, { cep: "01310100", shippingMethod: "correios-gratis" }).shipping).toBe(0);
    expect(summarize(threePacks, { cep: "01310100", shippingMethod: "sedex" }).shipping).toBe(25.45);
    expect(summarize(threePacks, { cep: "01310100", shippingMethod: "correios-expresso" }).shipping).toBe(27.36);
  });
});

describe("kits (desconto progressivo)", () => {
  it("prices fixed kits from the 250 g flavor prices", async () => {
    // @ts-expect-error plain browser module without type declarations
    const { BUNDLES, findKit } = await import("../../public/cart/cart-core.js");
    expect(BUNDLES).toHaveLength(6);
    expect(findKit("kit-dupla-classica").price).toBe(68.19); // 2 × 35,89 − 5%
    expect(findKit("kit-dupla-classica").dose).toBe("2 × 250 g");
    expect(findKit("kit-trio-favoritos").price).toBe(96.9); // 3 × 35,89 − 10%
    expect(findKit("kit-degustacao").price).toBe(200.98); // 7 × 35,89 − 20%
  });

  it("builds Leve 3 / Leve 5 only from valid flavors", async () => {
    // @ts-expect-error plain browser module without type declarations
    const { findKit } = await import("../../public/cart/cart-core.js");
    expect(findKit("leve5:leite.leite.70.zero-preto.limao").price).toBe(152.53);
    expect(findKit("leve3:leite.branco.rubi").dose).toBe("3 × 250 g");
    expect(findKit("leve3:leite.branco")).toBeNull();
    expect(findKit("leve3:leite.xx.rubi")).toBeNull();
    expect(findKit("leve4:leite.branco.rubi.70")).toBeNull();
  });

  it("gives free shipping to kits with 3+ packs", () => {
    expect(summarize([{ id: "kit-trio-favoritos", qty: 1 }]).shipping).toBe(0);
    expect(summarize([{ id: "kit-dupla-classica", qty: 1 }], { cep: "01001000" }).shipping).toBe(9.9);
  });
});

