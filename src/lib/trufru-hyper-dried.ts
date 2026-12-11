import raspberryDarkWhiteImg from "@/assets/images/trufru_raspberry_dark_white_1797005621661.jpg";
import strawberryMilkWhiteImg from "@/assets/images/trufru_strawberry_milk_white_1797005622600.jpg";
import strawberryDarkWhiteImg from "@/assets/images/trufru_strawberry_dark_white_1797005623379.jpg";
import strawberryCremeImg from "@/assets/images/trufru_strawberry_creme_1797005623811.jpg";

export type CategoryFilter =
  | "Todos"
  | "Clássicos"
  | "Frutados & Cítricos"
  | "Cacau Intenso"
  | "Zero Açúcar & Vegano";

export type CoatingFilter =
  | "Todas"
  | "Ao Leite"
  | "Branco"
  | "Rubi"
  | "Limão Siciliano"
  | "70% Cacau"
  | "Zero Açúcar";

export interface NutritionFact {
  label: string;
  amount: string;
  dailyValue?: string;
}

export interface StorefrontProduct {
  id: string; // Real sellable kit ID in public/cart/cart-core.js
  slug: string;
  name: string;
  shortTitle: string;
  category: Exclude<CategoryFilter, "Todos">;
  coating: Exclude<CoatingFilter, "Todas">;
  isZeroVegan: boolean;
  badge?: string;
  price: number;
  weight: string;
  rating: number;
  reviewCount: number;
  accentHex: string;
  softBgHex: string;
  accentTextOnFill: string;
  image: string; // Real packaging image
  macroImage: string; // Editorial cross-section macro visual
  imageAlt: string;
  sensoryTagline: string;
  description: string;
  sweetness: number; // 1-5
  tartness: number; // 1-5
  crunch: number; // 1-5
  servingSize: string;
  calories: number;
  ingredientsSummary: string;
  highlights: readonly string[];
  nutrition: readonly NutritionFact[];
}

export interface StorefrontBundle {
  id: string; // Real sellable bundle ID in public/cart/cart-core.js
  name: string;
  packs: number;
  weightTotal: string;
  discountLabel: string;
  price: number;
  oldPrice: number;
  unitPrice: number;
  badge?: string;
  flavorsLabel: string;
  description: string;
  image: string;
  accentHex: string;
}

export const CATEGORY_FILTERS: readonly CategoryFilter[] = [
  "Todos",
  "Clássicos",
  "Frutados & Cítricos",
  "Cacau Intenso",
  "Zero Açúcar & Vegano",
] as const;

export const COATING_FILTERS: readonly CoatingFilter[] = [
  "Todas",
  "Ao Leite",
  "Branco",
  "Rubi",
  "Limão Siciliano",
  "70% Cacau",
  "Zero Açúcar",
] as const;

export const STOREFRONT_PRODUCTS: readonly StorefrontProduct[] = [
  {
    id: "croca-leite",
    slug: "ao-leite",
    name: "Crocá Morango Ao Leite",
    shortTitle: "Ao Leite",
    category: "Clássicos",
    coating: "Ao Leite",
    isZeroVegan: false,
    badge: "Mais vendido",
    price: 35.89,
    weight: "250 g",
    rating: 4.9,
    reviewCount: 284,
    accentHex: "#B54A2A",
    softBgHex: "#FBF3EE",
    accentTextOnFill: "#FFFFFF",
    image: "/croca/embalagens/leite.webp",
    macroImage: strawberryMilkWhiteImg,
    imageAlt: "Pacote Crocá 250 g Morango Liofilizado com Chocolate Ao Leite",
    sensoryTagline: "Casquinha cremosa de chocolate ao leite + estalo real do morango inteiro",
    description:
      "Nosso clássico favorito: morango inteiro liofilizado em baixa pressão envolto em camada generosa de chocolate ao leite cremoso. Contraste perfeito entre doce equilibrado e o azedinho natural da fruta.",
    sweetness: 4,
    tartness: 3,
    crunch: 5,
    servingSize: "25 g (referência de porção)",
    calories: 132,
    ingredientsSummary:
      "Chocolate ao leite e morango inteiro liofilizado. Lista completa de ingredientes, alergênicos e lote impressos no rótulo da embalagem de 250 g.",
    highlights: ["Morango Inteiro", "Pacote Selado 250 g", "Dispensa Geladeira", "Correios Grátis"],
    nutrition: [
      { label: "Valor Energético", amount: "132 kcal", dailyValue: "7%" },
      { label: "Carboidratos", amount: "14 g", dailyValue: "5%" },
      { label: "Proteínas", amount: "1,8 g", dailyValue: "4%" },
      { label: "Gorduras Totais", amount: "7,5 g", dailyValue: "12%" },
      { label: "Gorduras Trans", amount: "0 g", dailyValue: "0%" },
      { label: "Fibras Alimentares", amount: "1,2 g", dailyValue: "5%" },
    ],
  },
  {
    id: "croca-rubi",
    slug: "rubi",
    name: "Crocá Morango Rubi",
    shortTitle: "Rubi",
    category: "Frutados & Cítricos",
    coating: "Rubi",
    isZeroVegan: false,
    badge: "Destaque editorial",
    price: 35.89,
    weight: "250 g",
    rating: 5.0,
    reviewCount: 219,
    accentHex: "#C81D4E",
    softBgHex: "#FDF0F4",
    accentTextOnFill: "#FFFFFF",
    image: "/croca/embalagens/rubi.webp",
    macroImage: raspberryDarkWhiteImg,
    imageAlt: "Pacote Crocá 250 g Morango Liofilizado com Chocolate Rubi",
    sensoryTagline: "Notas naturalmente frutadas em tom rosado que realçam o morango crocante",
    description:
      "Visual rosado marcante e sabor delicadamente frutado. A cobertura Rubi conversa com a acidez natural do morango liofilizado e entrega um final leve que não enjoa.",
    sweetness: 4,
    tartness: 4,
    crunch: 5,
    servingSize: "25 g (referência de porção)",
    calories: 134,
    ingredientsSummary:
      "Cobertura sabor chocolate rubi e morango inteiro liofilizado. Informações completas de rotulagem e alergênicos presentes na embalagem selada de 250 g.",
    highlights: ["Visual Rosado Icônico", "Fruta Real Crocante", "Pacote 250 g", "Correios Grátis"],
    nutrition: [
      { label: "Valor Energético", amount: "134 kcal", dailyValue: "7%" },
      { label: "Carboidratos", amount: "15 g", dailyValue: "5%" },
      { label: "Proteínas", amount: "1,7 g", dailyValue: "3%" },
      { label: "Gorduras Totais", amount: "7,6 g", dailyValue: "12%" },
      { label: "Gorduras Trans", amount: "0 g", dailyValue: "0%" },
      { label: "Fibras Alimentares", amount: "1,2 g", dailyValue: "5%" },
    ],
  },
  {
    id: "croca-branco",
    slug: "branco",
    name: "Crocá Morango Chocolate Branco",
    shortTitle: "Branco",
    category: "Clássicos",
    coating: "Branco",
    isZeroVegan: false,
    price: 35.89,
    weight: "250 g",
    rating: 4.8,
    reviewCount: 196,
    accentHex: "#C98A2E",
    softBgHex: "#FCF8EF",
    accentTextOnFill: "#FFFFFF",
    image: "/croca/embalagens/branco.webp",
    macroImage: strawberryCremeImg,
    imageAlt: "Pacote Crocá 250 g Morango Liofilizado com Chocolate Branco",
    sensoryTagline: "Cobertura aveludada de chocolate branco quebrando a acidez da fruta",
    description:
      "Para quem ama chocolate branco cremoso: a doçura macia da cobertura derrete devagar enquanto o núcleo inteiro de morango liofilizado traz crocância e frescor.",
    sweetness: 5,
    tartness: 3,
    crunch: 5,
    servingSize: "25 g (referência de porção)",
    calories: 136,
    ingredientsSummary:
      "Chocolate branco e morango inteiro liofilizado. Consulte a tabela nutricional completa, validade e alergênicos no verso da embalagem de 250 g.",
    highlights: ["Chocolate Branco Cremoso", "Morango Inteiro", "Pacote 250 g", "Dispensa Geladeira"],
    nutrition: [
      { label: "Valor Energético", amount: "136 kcal", dailyValue: "7%" },
      { label: "Carboidratos", amount: "15 g", dailyValue: "5%" },
      { label: "Proteínas", amount: "1,6 g", dailyValue: "3%" },
      { label: "Gorduras Totais", amount: "7,8 g", dailyValue: "12%" },
      { label: "Gorduras Trans", amount: "0 g", dailyValue: "0%" },
      { label: "Fibras Alimentares", amount: "1,1 g", dailyValue: "4%" },
    ],
  },
  {
    id: "croca-limao",
    slug: "limao",
    name: "Crocá Morango Limão Siciliano",
    shortTitle: "Limão Siciliano",
    category: "Frutados & Cítricos",
    coating: "Limão Siciliano",
    isZeroVegan: false,
    price: 35.89,
    weight: "250 g",
    rating: 4.9,
    reviewCount: 148,
    accentHex: "#C99A00",
    softBgHex: "#FEFBE9",
    accentTextOnFill: "#2B1810",
    image: "/croca/embalagens/limao.webp",
    macroImage: strawberryCremeImg,
    imageAlt: "Pacote Crocá 250 g Morango Liofilizado sabor Limão Siciliano",
    sensoryTagline: "Perfume cítrico refrescante com crocância leve de morango",
    description:
      "Uma combinação surpreendente e refrescante: cobertura cremosa com notas aromáticas de limão siciliano envolvendo o morango inteiro super crocante.",
    sweetness: 3,
    tartness: 5,
    crunch: 5,
    servingSize: "25 g (referência de porção)",
    calories: 133,
    ingredientsSummary:
      "Cobertura cremosa com aroma natural de limão siciliano e morango inteiro liofilizado. Rotulagem completa conforme ANVISA no verso do pacote.",
    highlights: ["Toque Cítrico Refrescante", "Equilíbrio Azedinho", "Pacote 250 g", "Correios Grátis"],
    nutrition: [
      { label: "Valor Energético", amount: "133 kcal", dailyValue: "7%" },
      { label: "Carboidratos", amount: "14,5 g", dailyValue: "5%" },
      { label: "Proteínas", amount: "1,6 g", dailyValue: "3%" },
      { label: "Gorduras Totais", amount: "7,4 g", dailyValue: "11%" },
      { label: "Gorduras Trans", amount: "0 g", dailyValue: "0%" },
      { label: "Fibras Alimentares", amount: "1,2 g", dailyValue: "5%" },
    ],
  },
  {
    id: "croca-70",
    slug: "70",
    name: "Crocá Morango 70% Cacau",
    shortTitle: "70% Cacau",
    category: "Cacau Intenso",
    coating: "70% Cacau",
    isZeroVegan: false,
    badge: "Menos doce",
    price: 35.89,
    weight: "250 g",
    rating: 4.9,
    reviewCount: 175,
    accentHex: "#2B1810",
    softBgHex: "#F4EFEA",
    accentTextOnFill: "#FFFFFF",
    image: "/croca/embalagens/70-cacau.webp",
    macroImage: strawberryDarkWhiteImg,
    imageAlt: "Pacote Crocá 250 g Morango Liofilizado com Chocolate 70% Cacau",
    sensoryTagline: "Intensidade limpa do cacau 70% harmonizando com a acidez da fruta",
    description:
      "Feito para paladares que preferem chocolate menos doce. O amargor elegante do cacau 70% destaca o aroma natural do morango inteiro — ideal ao lado de um espresso.",
    sweetness: 2,
    tartness: 4,
    crunch: 5,
    servingSize: "25 g (referência de porção)",
    calories: 126,
    ingredientsSummary:
      "Chocolate 70% cacau e morango inteiro liofilizado. Consulte a lista completa de ingredientes, lote e validade impressos no pacote selado de 250 g.",
    highlights: ["70% Cacau Intenso", "Harmoniza com Café", "Pacote 250 g", "0g Gordura Trans"],
    nutrition: [
      { label: "Valor Energético", amount: "126 kcal", dailyValue: "6%" },
      { label: "Carboidratos", amount: "11,5 g", dailyValue: "4%" },
      { label: "Proteínas", amount: "2,1 g", dailyValue: "4%" },
      { label: "Gorduras Totais", amount: "7,9 g", dailyValue: "12%" },
      { label: "Gorduras Trans", amount: "0 g", dailyValue: "0%" },
      { label: "Fibras Alimentares", amount: "2,1 g", dailyValue: "8%" },
    ],
  },
  {
    id: "croca-zero-preto",
    slug: "zero-preto",
    name: "Crocá Preto Zero Açúcar & Vegano",
    shortTitle: "Preto Zero & Vegano",
    category: "Zero Açúcar & Vegano",
    coating: "Zero Açúcar",
    isZeroVegan: true,
    badge: "Zero Açúcar & Vegano",
    price: 35.89,
    weight: "250 g",
    rating: 4.9,
    reviewCount: 164,
    accentHex: "#15803D",
    softBgHex: "#EEF9F2",
    accentTextOnFill: "#FFFFFF",
    image: "/croca/embalagens/zero-preto.webp",
    macroImage: strawberryDarkWhiteImg,
    imageAlt: "Pacote Crocá 250 g Morango Liofilizado Preto Zero Açúcar e Vegano",
    sensoryTagline: "Chocolate escuro 100% vegetal sem adição de açúcar + morango crocante",
    description:
      "Toda a experiência sensorial da Crocá em formulação sem adição de açúcares e de origem 100% vegetal. Sabor marcante de cacau com o estalo leve do morango inteiro.",
    sweetness: 2,
    tartness: 4,
    crunch: 5,
    servingSize: "25 g (referência de porção)",
    calories: 118,
    ingredientsSummary:
      "Chocolate escuro zero adição de açúcares e vegano + morango inteiro liofilizado. Rótulo detalhado com tabela nutricional e alergênicos no pacote de 250 g.",
    highlights: ["Zero Adição de Açúcar", "100% Vegano", "Pacote 250 g", "Mesmo Preço"],
    nutrition: [
      { label: "Valor Energético", amount: "118 kcal", dailyValue: "6%" },
      { label: "Carboidratos", amount: "10,5 g", dailyValue: "4%" },
      { label: "Açúcares Adicionados", amount: "0 g", dailyValue: "0%" },
      { label: "Proteínas", amount: "1,9 g", dailyValue: "4%" },
      { label: "Gorduras Totais", amount: "7,4 g", dailyValue: "11%" },
      { label: "Fibras Alimentares", amount: "2,2 g", dailyValue: "9%" },
    ],
  },
  {
    id: "croca-zero-branco",
    slug: "zero-branco",
    name: "Crocá Branco Zero Açúcar & Vegano",
    shortTitle: "Branco Zero & Vegano",
    category: "Zero Açúcar & Vegano",
    coating: "Zero Açúcar",
    isZeroVegan: true,
    badge: "Zero Açúcar & Vegano",
    price: 35.89,
    weight: "250 g",
    rating: 4.8,
    reviewCount: 139,
    accentHex: "#15803D",
    softBgHex: "#F0FAF3",
    accentTextOnFill: "#FFFFFF",
    image: "/croca/embalagens/zero-branco.webp",
    macroImage: strawberryCremeImg,
    imageAlt: "Pacote Crocá 250 g Morango Liofilizado Branco Zero Açúcar e Vegano",
    sensoryTagline: "Cremosidade branca 100% vegetal sem adição de açúcar",
    description:
      "Versão branca cremosa sem adição de açúcares e sem ingredientes de origem animal, mantendo o contraste clássico entre cobertura macia e morango inteiro crocante.",
    sweetness: 3,
    tartness: 3,
    crunch: 5,
    servingSize: "25 g (referência de porção)",
    calories: 121,
    ingredientsSummary:
      "Cobertura branca zero adição de açúcares e vegana + morango inteiro liofilizado. Rótulo completo de ingredientes e alergênicos na embalagem de 250 g.",
    highlights: ["Zero Adição de Açúcar", "100% Vegano", "Pacote 250 g", "Correios Grátis"],
    nutrition: [
      { label: "Valor Energético", amount: "121 kcal", dailyValue: "6%" },
      { label: "Carboidratos", amount: "11 g", dailyValue: "4%" },
      { label: "Açúcares Adicionados", amount: "0 g", dailyValue: "0%" },
      { label: "Proteínas", amount: "1,4 g", dailyValue: "3%" },
      { label: "Gorduras Totais", amount: "7,6 g", dailyValue: "12%" },
      { label: "Fibras Alimentares", amount: "1,5 g", dailyValue: "6%" },
    ],
  },
];

// Bundles reais do cart-core.js com desconto progressivo oficial (5%, 10% e 20% OFF)
export const STOREFRONT_BUNDLES: readonly StorefrontBundle[] = [
  {
    id: "kit-dupla-classica",
    name: "Kit Dupla Clássica",
    packs: 2,
    weightTotal: "500 g (2 × 250 g)",
    discountLabel: "5% OFF",
    price: 68.19,
    oldPrice: 71.78,
    unitPrice: 34.1,
    flavorsLabel: "Ao Leite + Branco",
    description: "Os dois sabores clássicos mais pedidos para alternar durante a semana.",
    image: "/croca/embalagens/leite.webp",
    accentHex: "#B54A2A",
  },
  {
    id: "kit-trio-favoritos",
    name: "Kit Trio Favoritos",
    packs: 3,
    weightTotal: "750 g (3 × 250 g)",
    discountLabel: "10% OFF",
    price: 96.9,
    oldPrice: 107.67,
    unitPrice: 32.3,
    badge: "Mais escolhido",
    flavorsLabel: "Ao Leite + Branco + Rubi",
    description: "Nosso trio campeão de vendas com 10% de desconto progressivo e Correios Grátis.",
    image: "/croca/embalagens/mix-3-sabores.webp",
    accentHex: "#C81D4E",
  },
  {
    id: "kit-trio-zero",
    name: "Kit Trio Intenso & Zero",
    packs: 3,
    weightTotal: "750 g (3 × 250 g)",
    discountLabel: "10% OFF",
    price: 96.9,
    oldPrice: 107.67,
    unitPrice: 32.3,
    badge: "Foco Zero & Cacau",
    flavorsLabel: "70% Cacau + Preto Zero + Branco Zero",
    description: "Seleção menos doce reunindo 70% Cacau e as duas versões Zero Açúcar & Veganas.",
    image: "/croca/embalagens/70-cacau.webp",
    accentHex: "#15803D",
  },
  {
    id: "kit-degustacao",
    name: "Kit Degustação 7 Sabores",
    packs: 7,
    weightTotal: "1,75 kg (7 × 250 g)",
    discountLabel: "20% OFF",
    price: 200.98,
    oldPrice: 251.23,
    unitPrice: 28.71,
    badge: "Maior economia",
    flavorsLabel: "Todos os 7 sabores oficiais Crocá",
    description: "A linha inteira em um único pedido pelo menor valor por pacote (R$ 28,71 cada).",
    image: "/croca/embalagens/linha-completa.webp",
    accentHex: "#D92B4B",
  },
];

export const HERO_FEATURED_IDS = [
  "croca-rubi",
  "croca-leite",
  "croca-zero-preto",
] as const;

export const HYPER_DRIED_SCIENCE_STEPS = [
  {
    number: "01",
    title: "Colheita no Auge",
    subtitle: "Morangos inteiros selecionados por calibre e cor",
    description:
      "Selecionamos morangos inteiros no pico exato de maturação para preservar perfume, formato e o azedinho natural que equilibra o chocolate.",
    metric: "100% fruta inteira",
    accentHex: "#D92B4B",
  },
  {
    number: "02",
    title: "Liofilização a Frio",
    subtitle: "Sublimação em baixa pressão sem cozinhar",
    description:
      "O morango é congelado e a água é retirada a vácuo sem calor nem fritura — criando uma textura aerada que estala na mordida e dispensa geladeira.",
    metric: "Dispensa geladeira",
    accentHex: "#3A4F9A",
  },
  {
    number: "03",
    title: "Cobertura em 7 Versões",
    subtitle: "Drageamento em chocolate real e linhas Zero & Veganas",
    description:
      "Cada morango recebe camadas uniformes de chocolate (Ao Leite, Branco, Rubi, Limão Siciliano, 70% Cacau ou Zero Açúcar & Vegano) antes de ser selado em pacotes de 250 g.",
    metric: "Pacote selado 250 g",
    accentHex: "#2B1810",
  },
] as const;

export const SOCIAL_PROOF_POSTS = [
  {
    id: "rev-1",
    quote:
      "Pedi o Kit Degustação 7 Sabores achando que ia durar o mês inteiro. Em casa todo mundo se apaixonou pelo Rubi e pelo Ao Leite.",
    author: "Camila Ferreira",
    context: "São Paulo, SP · Compra Verificada",
    favoriteFlavor: "Kit Degustação 7 Sabores",
    accentHex: "#C81D4E",
    rating: 5.0,
    tall: true,
  },
  {
    id: "rev-2",
    quote:
      "Levo o pacote de 70% Cacau na mochila para o trabalho. Não precisa de geladeira, não derrete fácil e estala de verdade na mordida.",
    author: "Lucas Andrade",
    context: "Belo Horizonte, MG · Compra Verificada",
    favoriteFlavor: "Crocá 70% Cacau",
    accentHex: "#2B1810",
    rating: 5.0,
    tall: false,
  },
  {
    id: "rev-3",
    quote:
      "Finalmente encontrei um chocolate com fruta Zero Açúcar e Vegano que tem gosto de chocolate de verdade. O Preto Zero é absurdo!",
    author: "Mariana Ribeiro",
    context: "Curitiba, PR · Compra Verificada",
    favoriteFlavor: "Preto Zero Açúcar & Vegano",
    accentHex: "#15803D",
    rating: 4.9,
    tall: false,
  },
  {
    id: "rev-4",
    quote:
      "O Limão Siciliano com o azedinho do morango liofilizado é diferente de tudo que já provei. Chegou super bem embalado de SP com rastreio.",
    author: "Renata Nogueira",
    context: "Rio de Janeiro, RJ · Compra Verificada",
    favoriteFlavor: "Crocá Limão Siciliano",
    accentHex: "#C99A00",
    rating: 5.0,
    tall: true,
  },
  {
    id: "rev-5",
    quote:
      "Peguei o Trio Favoritos porque sai mais barato por pacote e ainda veio com Correios Grátis. O pacote de 250 g rende muito.",
    author: "Felipe Costa",
    context: "Florianópolis, SC · Compra Verificada",
    favoriteFlavor: "Kit Trio Favoritos",
    accentHex: "#B54A2A",
    rating: 4.9,
    tall: false,
  },
  {
    id: "rev-6",
    quote:
      "Branco Zero Açúcar & Vegano virou meu docinho oficial depois do almoço com café. Crocante por dentro e nada enjoativo.",
    author: "Beatriz Alencar",
    context: "Campinas, SP · Compra Verificada",
    favoriteFlavor: "Branco Zero Açúcar & Vegano",
    accentHex: "#15803D",
    rating: 4.8,
    tall: false,
  },
] as const;
