// Mídia e textos de cada quiz de produto (/quizz/<slug>), no mesmo formato do /quizz do Morango.
// Para trocar uma foto ou adicionar vídeo: coloque o arquivo em public/croca/produtos/<slug>/ e
// aponte aqui. Vídeos (type: "video") tocam igual aos do /quizz original.
// Textos: só o que o catálogo afirma, sem validade, ingredientes ou alegações não confirmadas.

import { findCatalogProductBySlug, type CatalogProductRecord } from "@/lib/catalog";

export type MediaSlide =
  | { id: string; type: "video"; src: string; poster: string; thumb: string; caption: string; label: string }
  | { id: string; type: "image"; src: string; thumb: string; caption: string; label: string };

export type ProdutoQuizMedia = {
  heroTitle: { before: string; italic: string; after: string };
  heroLead: string;
  heroSlides: MediaSlide[];
  sensationTitle: { before: string; italic: string; after: string };
  sensationLead: string;
  sensationMedia: MediaSlide;
  sensationCaption: string;
  processTitle: { before: string; italic: string; after: string };
  processMedia: { step: number; type: "video" | "image"; src: string; poster?: string }[];
  compareTitle: { before: string; italic: string; after: string };
  compareLead: string;
  competitor: string;
  compareRows: { label: string; croca: string; other: string }[];
  finalTitle: { before: string; italic: string; after: string };
};

const P = "/croca/produtos";
const PROC = {
  selecao: `${P}/processo-selecao.webp`,
  liof: `${P}/processo-liofilizacao.webp`,
  drageado: `${P}/processo-drageado.webp`,
  envio: `${P}/processo-envio.webp`,
};

function slides(slug: string, name: string): MediaSlide[] {
  return [
    { id: "mao", type: "image", src: `${P}/${slug}-mao.webp`, thumb: `${P}/${slug}-mao.webp`, caption: `${name} na mão, pronto para a primeira mordida.`, label: "Na mão" },
    { id: "detalhe", type: "image", src: `${P}/${slug}-detalhe.webp`, thumb: `${P}/${slug}-detalhe.webp`, caption: `Close do ${name}.`, label: "Detalhe" },
    { id: "mesa", type: "image", src: `${P}/${slug}-mesa.webp`, thumb: `${P}/${slug}-mesa.webp`, caption: `${name} servido na mesa.`, label: "Na mesa" },
    { id: "pacote", type: "image", src: `${P}/${slug}.webp`, thumb: `${P}/${slug}.webp`, caption: `Pacote ${name} · 250 g.`, label: "Pacote" },
    { id: "envio", type: "image", src: PROC.envio, thumb: PROC.envio, caption: "Pacotes selados, prontos para envio.", label: "Envio" },
  ];
}

const CHOC_ROWS = (other: string) => [
  { label: "Preparo", croca: "Pronto: é só abrir o pacote", other: "Derreter, banhar e esperar firmar" },
  { label: "Cozinha", croca: "Nenhuma bagunça", other: "Panela, tigela e chocolate no balcão" },
  { label: "Embalagem", croca: "Pacote selado de 250 g", other: other },
  { label: "Levar na bolsa", croca: "Sim, no pacote selado", other: "Difícil: derrete e amassa" },
  { label: "Para presentear", croca: "Pronto, já embalado", other: "Precisa de caixa e cuidado" },
];

const FRUIT_ROWS = (fresh: string) => [
  { label: "Preparo", croca: "Pronto: é só abrir o pacote", other: `${fresh}: lavar, descascar, cortar` },
  { label: "Textura", croca: "Leve e crocante", other: "Macia e suculenta" },
  { label: "Embalagem", croca: "Pacote selado de 250 g", other: "Pote ou saco da feira" },
  { label: "Levar na bolsa", croca: "Sim, sem melar", other: "Mela e amassa" },
];

const MEDIA: Record<string, ProdutoQuizMedia> = {
  "raspberry-white": {
    heroTitle: { before: "Você ainda não experimentou uma ", italic: "framboesa assim", after: "." },
    heroLead: "Framboesa crocante envolvida em chocolate branco cremoso: o azedinho da fruta e a doçura do chocolate na mesma mordida.",
    heroSlides: slides("raspberry-white", "Raspberry White"),
    sensationTitle: { before: "Uma mordida, ", italic: "dois mundos", after: "." },
    sensationLead: "O chocolate branco derrete primeiro. Depois vem a framboesa, com seu sabor marcante.",
    sensationMedia: slides("raspberry-white", "Raspberry White")[1]!,
    sensationCaption: "O branco cremoso por fora e a framboesa por dentro.",
    processTitle: { before: "Da framboesa ao ", italic: "chocolate branco", after: "." },
    processMedia: [],
    compareTitle: { before: "Framboesa com chocolate branco, ", italic: "sem trabalho", after: "." },
    compareLead: "Fazer em casa dá trabalho e não dura na bolsa. O Raspberry White já vem pronto, no pacote.",
    competitor: "Feito em casa",
    compareRows: CHOC_ROWS("Pote ou travessa"),
    finalTitle: { before: "Pronto para provar o seu ", italic: "Raspberry White", after: "?" },
  },
  "grape-noir": {
    heroTitle: { before: "Você ainda não experimentou uma ", italic: "uva assim", after: "." },
    heroLead: "Uva envolvida em chocolate amargo: o frutado da uva com a intensidade do cacau, para quem gosta de sabores marcantes.",
    heroSlides: slides("grape-noir", "Grape Noir"),
    sensationTitle: { before: "Cacau intenso, ", italic: "fruta no centro", after: "." },
    sensationLead: "A casquinha de chocolate amargo abre a mordida. A uva vem logo depois e equilibra o amargor.",
    sensationMedia: slides("grape-noir", "Grape Noir")[1]!,
    sensationCaption: "Chocolate amargo por fora, uva por dentro.",
    processTitle: { before: "Da uva ao ", italic: "cacau intenso", after: "." },
    processMedia: [],
    compareTitle: { before: "Uva com chocolate, ", italic: "sem sujar a cozinha", after: "." },
    compareLead: "O bombom de uva feito em casa dá trabalho e precisa de geladeira. O Grape Noir vem pronto no pacote.",
    competitor: "Bombom de uva caseiro",
    compareRows: CHOC_ROWS("Travessa na geladeira"),
    finalTitle: { before: "Pronto para provar o seu ", italic: "Grape Noir", after: "?" },
  },
  "banana-bites": {
    heroTitle: { before: "O clássico ", italic: "banana com chocolate", after: ", em bites." },
    heroLead: "Pedaços de banana cobertos de chocolate, num formato pequeno para beliscar e dividir.",
    heroSlides: slides("banana-bites", "Banana Bites"),
    sensationTitle: { before: "Pequenos bites, ", italic: "grandes momentos", after: "." },
    sensationLead: "Banana e chocolate: a combinação que todo mundo conhece, pronta para abrir e dividir.",
    sensationMedia: slides("banana-bites", "Banana Bites")[1]!,
    sensationCaption: "Banana coberta de chocolate em pedaços pequenos.",
    processTitle: { before: "Da banana ao ", italic: "chocolate", after: "." },
    processMedia: [],
    compareTitle: { before: "Banana com chocolate, ", italic: "sem congelar nada", after: "." },
    compareLead: "A receita caseira precisa de freezer e não sai de casa. O Banana Bites vem pronto no pacote.",
    competitor: "Receita caseira",
    compareRows: CHOC_ROWS("Pote no freezer"),
    finalTitle: { before: "Pronto para provar o seu ", italic: "Banana Bites", after: "?" },
  },
  "almond-crunch": {
    heroTitle: { before: "Crocância ", italic: "em dobro", after: "." },
    heroLead: "Amêndoas cobertas de chocolate: a textura da castanha com uma cobertura que derrete devagar.",
    heroSlides: slides("almond-crunch", "Almond Crunch"),
    sensationTitle: { before: "Amêndoa e chocolate, ", italic: "do jeito certo", after: "." },
    sensationLead: "Primeiro o chocolate, depois o estalo da amêndoa. Combina muito com café.",
    sensationMedia: slides("almond-crunch", "Almond Crunch")[1]!,
    sensationCaption: "Amêndoa inteira dentro da cobertura de chocolate.",
    processTitle: { before: "Da amêndoa ao ", italic: "drageado", after: "." },
    processMedia: [],
    compareTitle: { before: "Amêndoa com chocolate, ", italic: "pronta para o café", after: "." },
    compareLead: "Dragear em casa é trabalhoso. O Almond Crunch já vem drageado e embalado.",
    competitor: "Feito em casa",
    compareRows: CHOC_ROWS("Pote"),
    finalTitle: { before: "Pronto para provar o seu ", italic: "Almond Crunch", after: "?" },
  },
  "pistachio-dark": {
    heroTitle: { before: "Pistache com ", italic: "chocolate amargo", after: "." },
    heroLead: "Pistaches envolvidos em chocolate amargo, numa combinação intensa para quem prefere menos doce.",
    heroSlides: slides("pistachio-dark", "Pistachio Dark"),
    sensationTitle: { before: "O verde do pistache, ", italic: "o escuro do cacau", after: "." },
    sensationLead: "Uma combinação gourmet para degustar devagar ou presentear.",
    sensationMedia: slides("pistachio-dark", "Pistachio Dark")[1]!,
    sensationCaption: "Pistache dentro da casquinha de chocolate amargo.",
    processTitle: { before: "Do pistache ao ", italic: "cacau intenso", after: "." },
    processMedia: [],
    compareTitle: { before: "Pistache com chocolate, ", italic: "sem fila", after: "." },
    compareLead: "Sem derreter chocolate nem caçar pistache: o Pistachio Dark vem pronto no pacote.",
    competitor: "Feito em casa",
    compareRows: CHOC_ROWS("Pote"),
    finalTitle: { before: "Pronto para provar o seu ", italic: "Pistachio Dark", after: "?" },
  },
  "fruit-mix": {
    heroTitle: { before: "Várias frutas, ", italic: "um só crocante", after: "." },
    heroLead: "Uma seleção de frutas liofilizadas no mesmo pacote: cores, formatos e sabores diferentes, todos leves e crocantes.",
    heroSlides: slides("fruit-mix", "Fruit Mix"),
    sensationTitle: { before: "Cada fruta, ", italic: "uma surpresa", after: "." },
    sensationLead: "A liofilização tira a água sem cozinhar a fruta: fica leve e estala na mordida.",
    sensationMedia: slides("fruit-mix", "Fruit Mix")[1]!,
    sensationCaption: "Frutas liofilizadas variadas, leves e crocantes.",
    processTitle: { before: "Da fruta fresca ao ", italic: "crocante", after: "." },
    processMedia: [],
    compareTitle: { before: "Fruta de verdade, ", italic: "sem melar", after: "." },
    compareLead: "A fruta fresca mela e estraga rápido. O Fruit Mix vai na bolsa e fica crocante.",
    competitor: "Fruta fresca",
    compareRows: FRUIT_ROWS("Fruta fresca"),
    finalTitle: { before: "Pronto para provar o seu ", italic: "Fruit Mix", after: "?" },
  },
  "mango-crisps": {
    heroTitle: { before: "Você ainda não experimentou uma ", italic: "manga assim", after: "." },
    heroLead: "Fatias de manga liofilizada: o sabor tropical da fruta numa textura leve e crocante.",
    heroSlides: slides("mango-crisps", "Mango Crisps"),
    sensationTitle: { before: "Parece bala, ", italic: "é só manga", after: "." },
    sensationLead: "A fatia estala na mordida e libera o aroma tropical da manga.",
    sensationMedia: slides("mango-crisps", "Mango Crisps")[1]!,
    sensationCaption: "Fatias de manga leves e crocantes.",
    processTitle: { before: "Da manga madura às ", italic: "fatias crocantes", after: "." },
    processMedia: [],
    compareTitle: { before: "Manga de verdade, ", italic: "sem descascar", after: "." },
    compareLead: "A manga fresca dá trabalho e mela. O Mango Crisps vem pronto e vai na bolsa.",
    competitor: "Manga fresca",
    compareRows: FRUIT_ROWS("Manga fresca"),
    finalTitle: { before: "Pronto para provar o seu ", italic: "Mango Crisps", after: "?" },
  },
  "date-pistachio": {
    heroTitle: { before: "Tâmara recheada com ", italic: "pistache", after: "." },
    heroLead: "A maciez e a doçura da tâmara com o sabor marcante do pistache, pronta para servir.",
    heroSlides: slides("date-pistachio", "Date Pistachio"),
    sensationTitle: { before: "Macia por fora, ", italic: "verde por dentro", after: "." },
    sensationLead: "Uma sobremesa gourmet que não precisa de cozinha: abra e sirva.",
    sensationMedia: slides("date-pistachio", "Date Pistachio")[1]!,
    sensationCaption: "Tâmara recheada com pistache.",
    processTitle: { before: "Da tâmara ao ", italic: "recheio de pistache", after: "." },
    processMedia: [],
    compareTitle: { before: "A entradinha que impressiona, ", italic: "sem cozinhar", after: "." },
    compareLead: "Rechear tâmara em casa leva tempo. O Date Pistachio já vem recheado e embalado.",
    competitor: "Feito em casa",
    compareRows: CHOC_ROWS("Prato ou pote").filter((r) => r.label !== "Levar na bolsa"),
    finalTitle: { before: "Pronto para provar o seu ", italic: "Date Pistachio", after: "?" },
  },
  "fruit-selection": {
    heroTitle: { before: "Frutas e chocolate, ", italic: "em seleção", after: "." },
    heroLead: "Uma seleção de frutas secas com chocolate para degustar, dividir e presentear.",
    heroSlides: slides("fruit-selection", "Fruit Selection"),
    sensationTitle: { before: "Qual você ", italic: "come primeiro", after: "?" },
    sensationLead: "Frutas, coberturas e combinações diferentes no mesmo pacote.",
    sensationMedia: slides("fruit-selection", "Fruit Selection")[1]!,
    sensationCaption: "Frutas secas com chocolate, em combinações variadas.",
    processTitle: { before: "Da fruta à ", italic: "seleção", after: "." },
    processMedia: [],
    compareTitle: { before: "Uma seleção pronta, ", italic: "para presentear", after: "." },
    compareLead: "Montar uma seleção em casa dá trabalho. O Fruit Selection já vem pronto no pacote.",
    competitor: "Montar em casa",
    compareRows: CHOC_ROWS("Caixa ou pote"),
    finalTitle: { before: "Pronto para provar o seu ", italic: "Fruit Selection", after: "?" },
  },
  "yogurt-cubes": {
    heroTitle: { before: "Iogurte… ", italic: "crocante", after: "?" },
    heroLead: "Cubos de iogurte liofilizados: crocantes na mordida, que se dissolvem delicadamente na boca.",
    heroSlides: slides("yogurt-cubes", "Yogurt Cubes"),
    sensationTitle: { before: "Estala, ", italic: "depois derrete", after: "." },
    sensationLead: "Uma textura diferente de tudo: o cubo é crocante e se desfaz na boca.",
    sensationMedia: slides("yogurt-cubes", "Yogurt Cubes")[1]!,
    sensationCaption: "Cubos de iogurte liofilizados.",
    processTitle: { before: "Do iogurte ao ", italic: "cubo crocante", after: "." },
    processMedia: [],
    compareTitle: { before: "Iogurte que ", italic: "vai na bolsa", after: "." },
    compareLead: "O iogurte de pote precisa de geladeira e colher. O Yogurt Cubes vai no pacote.",
    competitor: "Iogurte de pote",
    compareRows: [
      { label: "Preparo", croca: "Pronto: é só abrir o pacote", other: "Precisa de colher" },
      { label: "Textura", croca: "Crocante que derrete", other: "Cremosa" },
      { label: "Embalagem", croca: "Pacote selado de 250 g", other: "Pote na geladeira" },
      { label: "Levar na bolsa", croca: "Sim, sem geladeira", other: "Precisa de refrigeração" },
    ],
    finalTitle: { before: "Pronto para provar o seu ", italic: "Yogurt Cubes", after: "?" },
  },
};

export function getProdutoQuizMedia(slug: string): ProdutoQuizMedia | null {
  return MEDIA[slug] ?? null;
}

export const PRODUTO_QUIZ_MEDIA_SLUGS = Object.keys(MEDIA);

/** Etapas de "Como é feito": textos do catálogo + mídia do manifesto (ou a imagem do catálogo). */
export function processSteps(product: CatalogProductRecord, media: ProdutoQuizMedia) {
  return product.howItIsMade.steps.map((s) => {
    const m = media.processMedia.find((x) => x.step === s.step);
    return {
      step: s.step,
      title: s.title,
      description: s.description,
      badge: s.badgeLabel,
      type: (m?.type ?? "image") as "video" | "image",
      src: m?.src ?? s.image,
      poster: m?.poster,
      alt: s.imageAlt,
    };
  });
}

export { findCatalogProductBySlug };
