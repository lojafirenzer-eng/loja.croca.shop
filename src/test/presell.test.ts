import { describe, expect, it } from "vitest";
import { buildStoreUrl, CROCA_STORE_BUY_URL } from "@/lib/presell-utm";
import {
  PRESELL_FLAVORS,
  PRESELL_KITS,
  PRESELL_SINGLE_PACK,
  buildQuizRecommendation,
} from "@/lib/presell-data";

describe("Presell UTM passthrough", () => {
  it("preserves all UTM and ad click parameters while keeping the #comprar hash", () => {
    const result = buildStoreUrl(
      CROCA_STORE_BUY_URL,
      "?utm_source=tiktok&utm_campaign=croca_frio&utm_content=video_01&fbclid=fb123&ttclid=tt456",
    );
    const parsed = new URL(result);
    expect(parsed.origin).toBe("https://www.croca.shop");
    expect(parsed.hash).toBe("#comprar");
    expect(parsed.searchParams.get("utm_source")).toBe("tiktok");
    expect(parsed.searchParams.get("utm_campaign")).toBe("croca_frio");
    expect(parsed.searchParams.get("utm_content")).toBe("video_01");
    expect(parsed.searchParams.get("fbclid")).toBe("fb123");
    expect(parsed.searchParams.get("ttclid")).toBe("tt456");
  });

  it("returns the base URL untouched when query string is empty", () => {
    expect(buildStoreUrl(CROCA_STORE_BUY_URL, "")).toBe("https://www.croca.shop/#comprar");
  });
});

describe("Presell official catalog and quiz recommendations", () => {
  it("lists all 7 official flavors including 2 Zero Açúcar & Vegano options", () => {
    expect(PRESELL_FLAVORS).toHaveLength(7);
    const zeroVegan = PRESELL_FLAVORS.filter((f) => f.isZeroVegan);
    expect(zeroVegan.map((f) => f.name)).toEqual([
      "Preto Zero Açúcar & Vegano",
      "Branco Zero Açúcar & Vegano",
    ]);
  });

  it("matches exact official prices for single pack and all progressive kits", () => {
    expect(PRESELL_SINGLE_PACK.totalPrice).toBe("R$ 35,89");
    expect(PRESELL_KITS.map((k) => [k.id, k.totalPrice])).toEqual([
      ["dupla", "R$ 68,19"],
      ["trio", "R$ 96,90"],
      ["leve-5", "R$ 152,53"],
      ["degustacao-7", "R$ 200,98"],
    ]);
  });

  it("computes personalized recommendations for 1 pack, Trio, and 7-flavor tasting kit", () => {
    const single = buildQuizRecommendation({
      chocolate: "zero-vegano",
      occasion: "bolsa-trabalho",
      pack: "pacote-1",
    });
    expect(single.price).toBe("R$ 35,89");
    expect(single.isZeroVegan).toBe(true);

    const trio = buildQuizRecommendation({
      chocolate: "frutado",
      occasion: "dividir-presente",
      pack: "trio-3",
    });
    expect(trio.price).toBe("R$ 96,90");
    expect(trio.discountBadge).toBe("10% OFF no Kit");

    const seven = buildQuizRecommendation({
      chocolate: "intenso",
      occasion: "todos-sabores",
      pack: "degustacao-7",
    });
    expect(seven.price).toBe("R$ 200,98");
    expect(seven.discountBadge).toBe("20% OFF no Kit");
  });
});
