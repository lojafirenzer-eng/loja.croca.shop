import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  BRAND_TRANSPARENCY_PILLARS,
  NEW_PRODUCTS,
  findCatalogProductBySlug,
  getRelatedProducts,
} from "@/lib/catalog";
// @ts-expect-error plain browser module without type declarations
import { KITS, CATALOG_PRODUCTS, findKit, isSellableKit, addItem, setQty, summarize, buildOrder } from "../../public/cart/cart-core.js";

const EXPECTED_SLUGS = [
  "raspberry-white",
  "grape-noir",
  "banana-bites",
  "almond-crunch",
  "pistachio-dark",
  "fruit-mix",
  "mango-crisps",
  "date-pistachio",
  "fruit-selection",
  "yogurt-cubes",
];

describe("Crocá 10-product catalog expansion (pré-lançamento suspenso até ficha técnica)", () => {
  it("registers exactly 10 individual products in pre-launch status with verified media assets on disk and transparent brand pillars", () => {
    expect(NEW_PRODUCTS).toHaveLength(10);
    expect(CATALOG_PRODUCTS).toHaveLength(10);
    expect(NEW_PRODUCTS.map((p) => p.slug)).toEqual(EXPECTED_SLUGS);

    expect(BRAND_TRANSPARENCY_PILLARS.length).toBeGreaterThanOrEqual(3);

    const publicDir = path.resolve(process.cwd(), "public");
    for (const product of NEW_PRODUCTS) {
      expect(findCatalogProductBySlug(product.slug)?.id).toBe(product.id);
      expect(product.name).toMatch(/^Crocá /);
      expect(product.publishStatus).toBe("em_breve");
      expect(product.availableForSale).toBe(false);
      expect(product.seoTitle.length).toBeGreaterThanOrEqual(25);
      expect(product.seoDescription.length).toBeGreaterThanOrEqual(80);
      expect(product.highlights.length).toBeGreaterThanOrEqual(3);
      expect(product.faqs.length).toBeGreaterThanOrEqual(3);
      expect(product.consumptionMoments.length).toBe(4);
      expect(product.gallery).toHaveLength(6);
      expect(product.experienceCards).toHaveLength(3);
      expect(product.howItIsMade.steps).toHaveLength(4);

      // Temporary test pricing must NEVER silently copy strawberry R$ 35.89
      expect(product.promoPrice).not.toBe(35.89);
      expect(product.priceStatus).toBe("temporario_teste");
      expect(product.weightStatus).toBe("referencia_teste");

      // Unconfirmed technical fields must remain honestly null/pending
      expect(product.ingredients).toBeNull();
      expect(product.nutritionalInfo).toBeNull();
      expect(product.allergens).toBeNull();
      expect(product.shelfLife).toBeNull();
      expect(product.storage).toBeNull();

      // Verify every referenced image exists under /public
      const mainFile = path.join(publicDir, product.mainImage.replace(/^\//, ""));
      expect(fs.existsSync(mainFile)).toBe(true);
      for (const item of product.gallery) {
        const galFile = path.join(publicDir, item.src.replace(/^\//, ""));
        expect(fs.existsSync(galFile)).toBe(true);
        expect(item.alt.trim().length).toBeGreaterThan(10);
      }
      for (const card of product.experienceCards) {
        const expFile = path.join(publicDir, card.image.replace(/^\//, ""));
        expect(fs.existsSync(expFile)).toBe(true);
        expect(card.alt.trim().length).toBeGreaterThan(10);
      }
      for (const step of product.howItIsMade.steps) {
        const stepFile = path.join(publicDir, step.image.replace(/^\//, ""));
        expect(fs.existsSync(stepFile)).toBe(true);
        expect(step.imageAlt.trim().length).toBeGreaterThan(10);
      }

      // Related products always resolve to 4 distinct valid items
      const related = getRelatedProducts(product);
      expect(related).toHaveLength(4);
      expect(related.every((r) => r.slug !== product.slug)).toBe(true);
    }
  });

  it("enforces Crocá Grape Noir provisional description with grape preparation kept pending", () => {
    const grape = findCatalogProductBySlug("grape-noir");
    expect(grape).not.toBeNull();
    expect(grape!.fullDescription).toBe(
      "Uvas combinadas com cobertura de chocolate amargo, em uma experiência que une sabor frutado e intensidade do cacau.",
    );
    expect(grape!.preparationNote).toMatch(/pendente/i);
    // Description and craft steps must not falsely claim fresh, dried, or freeze-dried grape
    expect(grape!.fullDescription.toLowerCase()).not.toMatch(/liofilizad|passa|fresca|seca/);
    const stepTwoText = grape!.howItIsMade.steps[1]?.description ?? "";
    expect(stepTwoText).toMatch(/pendente|fornecedor/i);
  });

  it("keeps the 7 strawberry flavors sellable while blocking all 10 pre-launch SKUs from cart addition", () => {
    expect(KITS).toHaveLength(7);

    for (const kit of KITS) {
      expect(isSellableKit(kit.id)).toBe(true);
    }

    for (const product of NEW_PRODUCTS) {
      const kit = findKit(product.id);
      expect(kit).not.toBeNull();
      expect(kit.image).toBe(product.mainImage);
      expect(kit.availableForSale).toBe(false);
      expect(isSellableKit(product.id)).toBe(false);

      // Attempting to add a pre-launch product to the cart must be blocked
      const items = addItem([], product.id, 2);
      expect(items).toEqual([]);
    }

    // Active strawberry line continues working cleanly end-to-end
    let cart = addItem([], "croca-leite", 1);
    cart = addItem(cart, "croca-rubi", 2);
    const summary = summarize(cart, { coupon: "PRIMEIRA15", cep: "01310000" });
    expect(summary.count).toBe(3);
    expect(summary.subtotal).toBe(107.67);
    expect(summary.freeShipping).toBe(true);
    expect(summary.shipping).toBe(0);

    const order = buildOrder(cart, { coupon: "PRIMEIRA15", cep: "01310000", shippingMethod: "correios-gratis" }, "https://croca.test");
    expect(order.products).toHaveLength(2);
    expect(order.totals.total).toBe(order.totals.products + order.totals.shipping - order.totals.discount);

    cart = setQty(cart, "croca-rubi", 0);
    expect(cart).toEqual([{ id: "croca-leite", qty: 1 }]);
  });

  it("enforces storewide consumer-protection compliance (CDC Art. 49, unified shipping, no fake reviews, preserved Rubi video)", async () => {
    const siteDir = path.resolve(process.cwd(), "src/site");
    const htmlFiles = fs.readdirSync(siteDir).filter((f) => f.endsWith(".html"));

    for (const file of htmlFiles) {
      const content = fs.readFileSync(path.join(siteDir, file), "utf8");
      expect(content).not.toMatch(/acima de R\$\s*97|R\$\s*97,00/i);
      expect(content).not.toContain("1.280");
      expect(content).not.toContain("aggregateRating");
    }

    const garantiaHtml = fs.readFileSync(path.join(siteDir, "garantia.html"), "utf8");
    expect(garantiaHtml.toLowerCase()).not.toContain("lacrado");
    expect(garantiaHtml.toLowerCase()).toContain("art. 49");
    expect(garantiaHtml).toContain("vendas@croca.shop");
    expect(garantiaHtml).toContain("48.277.183/0001-13");

    const privacidadeHtml = fs.readFileSync(path.join(siteDir, "politica-de-privacidade.html"), "utf8");
    expect(privacidadeHtml).toContain("privacidade@croca.shop");
    expect(privacidadeHtml).toContain("ANDALUZ COMÉRCIO DE ALIMENTOS LTDA");
    expect(privacidadeHtml).toContain("48.277.183/0001-13");
    expect(privacidadeHtml).toContain("R. Visconde de Parnaíba, 79");

    const produtoRoute = fs.readFileSync(path.resolve(process.cwd(), "src/routes/produto.$slug.tsx"), "utf8");
    expect(produtoRoute).not.toContain("STORE_REVIEWS");
    expect(produtoRoute).not.toContain("addToStoreCart");

    const quizzRoute = fs.readFileSync(path.resolve(process.cwd(), "src/routes/quizz.tsx"), "utf8");
    expect(quizzRoute).toContain("/assets/aistudio/Substituir_produto_e_traduzir_le__b14a78ec_t0-4.4_deb80231.mp4");
  });

  it("keeps home page intact while adding the subtle /produtos link", async () => {
    const mod = await import("@/site/index.html?raw");
    const html = mod.default;
    expect(html).toContain('href="/produtos"');
    expect(html).toContain("croca-leite");
    expect(html).toContain("croca-zero-branco");
    expect(html).toContain('class="buybar is-visible"');
  });
});
