// Motor do quiz individual de cada produto novo (/quizz/<slug>).
// Mesmo funil do /quizz do Morango: entrada → diagnóstico (3 perguntas) → recomendação → finalização.
// Como cada produto novo tem um único sabor, o diagnóstico recomenda a QUANTIDADE (1, 2 ou 3 pacotes)
// e um kit de 3 pacotes combinando o produto com itens relacionados do catálogo.
// Todo texto vem do catálogo (src/lib/catalog.ts); nada de alegação nova sobre o produto.

import {
  NEW_PRODUCTS,
  findCatalogProductBySlug,
  getRelatedProducts,
  type CatalogProductRecord,
  type ProductMoment,
} from "@/lib/catalog";

export type ParaQuem = "so-eu" | "dividir" | "presentear";
export type Frequencia = "de-vez-em-quando" | "alguns-dias" | "todo-dia";

export type ProdutoQuizAnswers = {
  momento: number | null; // índice em product.consumptionMoments
  paraQuem: ParaQuem | null;
  frequencia: Frequencia | null;
};

export const PARA_QUEM_OPTIONS: { value: ParaQuem; label: string; hint: string }[] = [
  { value: "so-eu", label: "Só pra mim", hint: "Meu momento, meu pacote." },
  { value: "dividir", label: "Dividir em casa", hint: "Vai pra mesa e todo mundo pega." },
  { value: "presentear", label: "Presentear", hint: "Quero surpreender alguém." },
];

export const FREQUENCIA_OPTIONS: { value: Frequencia; label: string; hint: string }[] = [
  { value: "de-vez-em-quando", label: "De vez em quando", hint: "Um agrado especial." },
  { value: "alguns-dias", label: "Alguns dias na semana", hint: "Sempre bom ter em casa." },
  { value: "todo-dia", label: "Quase todo dia", hint: "Não fico sem um docinho." },
];

export type ProdutoQuizRecommendation = {
  qty: 1 | 2 | 3;
  headline: string;
  reason: string;
  momentTip: string;
  kitIds: [string, string, string];
};

export function getQuizProduct(slug: string): CatalogProductRecord | null {
  return findCatalogProductBySlug(slug);
}

export const QUIZ_PRODUCT_SLUGS = NEW_PRODUCTS.map((p) => p.slug);

export function recommendedQty(a: Pick<ProdutoQuizAnswers, "paraQuem" | "frequencia">): 1 | 2 | 3 {
  let qty = 1;
  if (a.paraQuem === "dividir" || a.paraQuem === "presentear") qty += 1;
  if (a.frequencia === "todo-dia") qty += 1;
  if (a.frequencia === "alguns-dias" && a.paraQuem !== "so-eu") qty += 1;
  return Math.min(3, Math.max(1, qty)) as 1 | 2 | 3;
}

/** Kit de 3 pacotes: 2x o produto + 1x o primeiro relacionado disponível. */
export function defaultKitIds(product: CatalogProductRecord): [string, string, string] {
  const related = getRelatedProducts(product).filter((r) => r.publishStatus !== "rascunho" && r.stock > 0);
  const companion = related[0]?.id ?? product.id;
  return [product.id, product.id, companion];
}

export function lowerFirst(s: string): string {
  return s ? s.charAt(0).toLowerCase() + s.slice(1) : s;
}

export function computeProdutoRecommendation(
  product: CatalogProductRecord,
  answers: ProdutoQuizAnswers,
): ProdutoQuizRecommendation {
  const moment: ProductMoment | undefined =
    answers.momento !== null ? product.consumptionMoments[answers.momento] : undefined;
  const qty = recommendedQty(answers);
  const shortName = product.name.replace(/^Crocá\s+/, "");

  const headline = moment
    ? `${shortName} para ${lowerFirst(moment.title)}`
    : `Seu ${shortName} está pronto`;

  const quem =
    answers.paraQuem === "dividir"
      ? "Como vai dividir em casa"
      : answers.paraQuem === "presentear"
        ? "Para presentear"
        : "Para o seu momento";
  const reason =
    qty === 1
      ? `${quem}, 1 pacote é o ponto de partida certo para conhecer o ${shortName} no lançamento.`
      : qty === 2
        ? `${quem}, 2 pacotes garantem que ninguém fique sem — e você ainda tem um de reserva.`
        : `${quem} e no seu ritmo, 3 pacotes garantem reserva para a semana toda assim que as vendas abrirem.`;

  return {
    qty,
    headline,
    reason,
    momentTip: moment?.description ?? product.subtitle,
    kitIds: defaultKitIds(product),
  };
}

/** Produtos que podem entrar no kit de 3 deste quiz: o próprio + relacionados disponíveis. */
export function kitChoices(product: CatalogProductRecord): CatalogProductRecord[] {
  const related = getRelatedProducts(product).filter((r) => r.publishStatus !== "rascunho" && r.stock > 0);
  return [product, ...related];
}

/** Remove o rótulo "Foto real" das legendas: as imagens atuais são ilustrações. */
export function cleanCaption(caption: string): string {
  return caption.replace(/^Foto real:?\s*/i, "").replace(/^./, (c) => c.toUpperCase());
}
