import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { NEW_PRODUCTS } from "@/lib/catalog";
import { findKit } from "@/lib/cart";
import {
  QUIZ_PRODUCT_SLUGS,
  cleanCaption,
  computeProdutoRecommendation,
  getQuizProduct,
  kitChoices,
  recommendedQty,
} from "@/lib/produto-quizz";

describe("quiz individual por produto (/quizz/<slug>)", () => {
  it("existe um quiz para cada um dos 10 novos produtos, ligado ao carrinho real", () => {
    expect(QUIZ_PRODUCT_SLUGS).toHaveLength(NEW_PRODUCTS.length);
    for (const slug of QUIZ_PRODUCT_SLUGS) {
      const p = getQuizProduct(slug)!;
      expect(findKit(p.id)).not.toBeNull();
      expect(p.consumptionMoments.length).toBeGreaterThanOrEqual(2);
      for (const g of p.gallery) expect(fs.existsSync(path.join(process.cwd(), "public", g.src.split("?")[0]!))).toBe(true);
      for (const c of kitChoices(p)) expect(findKit(c.id)).not.toBeNull();
    }
  });

  it("recomenda 1 a 3 pacotes conforme as respostas", () => {
    expect(recommendedQty({ paraQuem: "so-eu", frequencia: "de-vez-em-quando" })).toBe(1);
    expect(recommendedQty({ paraQuem: "dividir", frequencia: "de-vez-em-quando" })).toBe(2);
    expect(recommendedQty({ paraQuem: "presentear", frequencia: "todo-dia" })).toBe(3);
    expect(recommendedQty({ paraQuem: "dividir", frequencia: "alguns-dias" })).toBe(3);
  });

  it("monta kit de 3 com o próprio produto e usa o momento escolhido no título", () => {
    const p = getQuizProduct("grape-noir")!;
    const r = computeProdutoRecommendation(p, { momento: 0, paraQuem: "so-eu", frequencia: "todo-dia" });
    expect(r.kitIds.filter((id) => id === p.id).length).toBeGreaterThanOrEqual(2);
    expect(r.headline).toContain("Grape Noir");
    expect(r.qty).toBe(2);
  });

  it("não chama ilustração de 'foto real'", () => {
    expect(cleanCaption("Foto real: degustação com espresso")).toBe("Degustação com espresso");
  });
});

import { PRODUTO_QUIZ_MEDIA_SLUGS, getProdutoQuizMedia, processSteps } from "@/lib/produto-quizz-media";

describe("mídia dos quizzes por produto", () => {
  it("cobre os 10 produtos e todos os arquivos existem", () => {
    expect(PRODUTO_QUIZ_MEDIA_SLUGS.sort()).toEqual([...QUIZ_PRODUCT_SLUGS].sort());
    const exists = (src: string) => fs.existsSync(path.join(process.cwd(), "public", src.split("?")[0]!));
    for (const slug of QUIZ_PRODUCT_SLUGS) {
      const m = getProdutoQuizMedia(slug)!;
      const p = getQuizProduct(slug)!;
      for (const s of m.heroSlides) { expect(exists(s.src)).toBe(true); expect(exists(s.thumb)).toBe(true); }
      expect(exists(m.sensationMedia.src)).toBe(true);
      for (const st of processSteps(p, m)) expect(exists(st.src)).toBe(true);
      expect(m.compareRows.length).toBeGreaterThanOrEqual(3);
    }
  });
});
