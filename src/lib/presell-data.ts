export type FlavorId =
  | "ao-leite"
  | "branco"
  | "rubi"
  | "limao-siciliano"
  | "70-cacau"
  | "preto-zero"
  | "branco-zero";

export interface PresellFlavor {
  id: FlavorId;
  name: string;
  shortNote: string;
  image: string;
  alt: string;
  isZeroVegan: boolean;
  highlightTag?: string;
}

export interface PresellKit {
  id: "unitario" | "dupla" | "trio" | "leve-5" | "degustacao-7";
  name: string;
  packs: number;
  discountLabel: string | null;
  totalPrice: string;
  unitPriceLabel: string;
  installmentLabel: string;
  badge?: string;
  image: string;
  description: string;
}

export const PRESELL_FLAVORS: readonly PresellFlavor[] = [
  {
    id: "ao-leite",
    name: "Ao Leite",
    shortNote: "Clássico cremoso que equilibra o azedinho natural do morango inteiro.",
    image: "/croca/embalagens/leite.webp",
    alt: "Pacote Crocá 250 g sabor Chocolate Ao Leite",
    isZeroVegan: false,
    highlightTag: "Clássico favorito",
  },
  {
    id: "branco",
    name: "Branco",
    shortNote: "Cobertura aveludada de chocolate branco com contraste frutado leve.",
    image: "/croca/embalagens/branco.webp",
    alt: "Pacote Crocá 250 g sabor Chocolate Branco",
    isZeroVegan: false,
  },
  {
    id: "rubi",
    name: "Rubi",
    shortNote: "Notas naturalmente frutadas e visual marcante em tom rosado.",
    image: "/croca/embalagens/rubi.webp",
    alt: "Pacote Crocá 250 g sabor Chocolate Rubi",
    isZeroVegan: false,
    highlightTag: "Visual icônico",
  },
  {
    id: "limao-siciliano",
    name: "Limão Siciliano",
    shortNote: "Toque cítrico refrescante que realça a crocância da fruta.",
    image: "/croca/embalagens/limao.webp",
    alt: "Pacote Crocá 250 g sabor Limão Siciliano",
    isZeroVegan: false,
  },
  {
    id: "70-cacau",
    name: "70% Cacau",
    shortNote: "Cacau intenso e menos doce para acompanhar café ou degustar devagar.",
    image: "/croca/embalagens/70-cacau.webp",
    alt: "Pacote Crocá 250 g sabor 70% Cacau",
    isZeroVegan: false,
  },
  {
    id: "preto-zero",
    name: "Preto Zero Açúcar & Vegano",
    shortNote: "Chocolate escuro sem adição de açúcar e 100% de origem vegetal.",
    image: "/croca/embalagens/zero-preto.webp",
    alt: "Pacote Crocá 250 g sabor Preto Zero Açúcar e Vegano",
    isZeroVegan: true,
  },
  {
    id: "branco-zero",
    name: "Branco Zero Açúcar & Vegano",
    shortNote: "Cremosidade vegetal sem adição de açúcar com morango crocante inteiro.",
    image: "/croca/embalagens/zero-branco.webp",
    alt: "Pacote Crocá 250 g sabor Branco Zero Açúcar e Vegano",
    isZeroVegan: true,
  },
] as const;

export const PRESELL_SINGLE_PACK: PresellKit = {
  id: "unitario",
  name: "1 Pacote Crocá (250 g)",
  packs: 1,
  discountLabel: null,
  totalPrice: "R$ 35,89",
  unitPriceLabel: "R$ 35,89/pacote",
  installmentLabel: "ou até 5x de R$ 7,18 sem juros",
  image: "/croca/embalagens/leite.webp",
  description: "Ideal para experimentar seu sabor favorito no pacote selado de 250 g.",
};

export const PRESELL_KITS: readonly PresellKit[] = [
  {
    id: "dupla",
    name: "Kit Dupla",
    packs: 2,
    discountLabel: "5% OFF",
    totalPrice: "R$ 68,19",
    unitPriceLabel: "R$ 34,10/pacote",
    installmentLabel: "ou até 5x de R$ 13,64 sem juros",
    image: "/croca/embalagens/pov-sabores.webp",
    description: "2 pacotes de 250 g (500 g no total) para alternar sabores na semana.",
  },
  {
    id: "trio",
    name: "Kit Trio Favoritos · Leve 3",
    packs: 3,
    discountLabel: "10% OFF",
    totalPrice: "R$ 96,90",
    unitPriceLabel: "R$ 32,30/pacote",
    installmentLabel: "ou até 5x de R$ 19,38 sem juros",
    badge: "Mais escolhido",
    image: "/croca/embalagens/mix-3-sabores.webp",
    description: "3 pacotes de 250 g (750 g no total) com 10% OFF e Correios Grátis.",
  },
  {
    id: "leve-5",
    name: "Kit Leve 5",
    packs: 5,
    discountLabel: "15% OFF",
    totalPrice: "R$ 152,53",
    unitPriceLabel: "R$ 30,51/pacote",
    installmentLabel: "ou até 5x de R$ 30,51 sem juros",
    image: "/croca/embalagens/linha-completa.webp",
    description: "5 pacotes de 250 g (1,25 kg no total) para dividir em casa ou presentear.",
  },
  {
    id: "degustacao-7",
    name: "Kit Degustação 7 Sabores",
    packs: 7,
    discountLabel: "20% OFF",
    totalPrice: "R$ 200,98",
    unitPriceLabel: "R$ 28,71/pacote",
    installmentLabel: "ou até 5x de R$ 40,20 sem juros",
    badge: "Maior economia",
    image: "/croca/embalagens/linha-completa.webp",
    description: "Os 7 sabores oficiais (1,75 kg no total) pelo menor preço por pacote.",
  },
] as const;

export const SENSATIONS = [
  {
    num: "01",
    title: "O Estalo",
    description:
      "A casquinha de chocolate quebra e revela o morango inteiro super crocante.",
  },
  {
    num: "02",
    title: "A Fruta Real",
    description:
      "O azedinho natural do morango liofilizado equilibra o doce na medida certa.",
  },
  {
    num: "03",
    title: "O Derreter",
    description:
      "O chocolate derrete devagar na boca sem deixar aquela sensação enjoativa.",
  },
] as const;

export const COMPARISON_ROWS = [
  {
    criterion: "Conservação",
    croca: "Temperatura ambiente — não precisa de geladeira",
    fresh: "Exige geladeira constante e vence em poucas horas",
  },
  {
    criterion: "Textura",
    croca: "Crocante e leve, estala na primeira mordida",
    fresh: "Mole, úmido e solta água rapidamente",
  },
  {
    criterion: "Transporte",
    croca: "Vai na bolsa, mochila ou trabalho sem sujeira",
    fresh: "Perecível, amassa fácil e vaza na embalagem",
  },
  {
    criterion: "Rendimento",
    croca: "Pacote selado de 250 g para consumir no seu ritmo",
    fresh: "Precisa consumir tudo no mesmo dia",
  },
] as const;

export type QuizChocolateChoice = "classico" | "frutado" | "intenso" | "zero-vegano";
export type QuizOccasionChoice = "almoco-cafe" | "bolsa-trabalho" | "dividir-presente" | "todos-sabores";
export type QuizPackChoice = "pacote-1" | "trio-3" | "degustacao-7";

export interface QuizAnswersState {
  chocolate: QuizChocolateChoice | null;
  occasion: QuizOccasionChoice | null;
  pack: QuizPackChoice | null;
}

export const QUIZ_QUESTIONS = {
  q1: {
    step: 1,
    question: "Qual tipo de chocolate mais te dá água na boca?",
    options: [
      {
        value: "classico" as const,
        label: "Clássico cremoso Ao Leite ou Branco",
        hint: "Equilíbrio confortável entre doçura cremosa e morango crocante.",
      },
      {
        value: "frutado" as const,
        label: "Frutado e cítrico como Rubi ou Limão",
        hint: "Contraste vibrante com notas cítricas e frutadas marcantes.",
      },
      {
        value: "intenso" as const,
        label: "Intenso 70% Cacau",
        hint: "Menos doce, cacau profundo e final limpo no paladar.",
      },
      {
        value: "zero-vegano" as const,
        label: "Zero Açúcar & Vegano",
        hint: "Opções Preto ou Branco sem adição de açúcar e de origem vegetal.",
      },
    ],
  },
  q2: {
    step: 2,
    question: "Como você pretende aproveitar seu Crocá?",
    options: [
      {
        value: "almoco-cafe" as const,
        label: "Docinho depois do almoço ou café",
        hint: "Algumas unidades já matam a vontade sem pesar.",
      },
      {
        value: "bolsa-trabalho" as const,
        label: "Levar na bolsa ou trabalho",
        hint: "Prático em temperatura ambiente, sem depender de geladeira.",
      },
      {
        value: "dividir-presente" as const,
        label: "Dividir em casa ou presentear",
        hint: "Pacotes selados de 250 g que rendem e surpreendem.",
      },
      {
        value: "todos-sabores" as const,
        label: "Experimentar todos os sabores",
        hint: "Comparar do Ao Leite ao 70% Cacau e às versões Zero.",
      },
    ],
  },
  q3: {
    step: 3,
    question: "Você prefere começar testando 1 sabor ou aproveitar o desconto progressivo nos kits?",
    options: [
      {
        value: "pacote-1" as const,
        label: "Quero começar com 1 pacote de 250 g",
        hint: "R$ 35,89 · Mesmo preço no Pix ou em até 5x de R$ 7,18.",
      },
      {
        value: "trio-3" as const,
        label: "Quero o Trio com 10% OFF",
        hint: "R$ 96,90 · 3 pacotes de 250 g (R$ 32,30 cada).",
      },
      {
        value: "degustacao-7" as const,
        label: "Quero o Kit Degustação 7 sabores com 20% OFF",
        hint: "R$ 200,98 · Todos os 7 sabores (R$ 28,71 cada).",
      },
    ],
  },
} as const;

export interface QuizRecommendation {
  headline: string;
  flavorSuggestion: string;
  kitName: string;
  discountBadge: string | null;
  price: string;
  perPackNote: string;
  installmentNote: string;
  rationale: string;
  image: string;
  imageAlt: string;
  isZeroVegan: boolean;
}

export function buildQuizRecommendation(answers: {
  chocolate: QuizChocolateChoice;
  occasion: QuizOccasionChoice;
  pack: QuizPackChoice;
}): QuizRecommendation {
  const flavorMap: Record<
    QuizChocolateChoice,
    {
      singleName: string;
      trioCombo: string;
      singleImage: string;
      tastingReason: string;
      isZeroVegan: boolean;
    }
  > = {
    classico: {
      singleName: "Crocá Ao Leite (ou Branco) — 250 g",
      trioCombo: "Ao Leite + Branco + Rubi",
      singleImage: "/croca/embalagens/leite.webp",
      tastingReason:
        "A casquinha cremosa quebra na primeira mordida e encontra o azedinho natural do morango inteiro sem ficar enjoativo.",
      isZeroVegan: false,
    },
    frutado: {
      singleName: "Crocá Rubi (ou Limão Siciliano) — 250 g",
      trioCombo: "Rubi + Limão Siciliano + Branco",
      singleImage: "/croca/embalagens/rubi.webp",
      tastingReason:
        "Combinação vibrante e refrescante que destaca o perfume natural do morango liofilizado com notas cítricas e frutadas.",
      isZeroVegan: false,
    },
    intenso: {
      singleName: "Crocá 70% Cacau — 250 g",
      trioCombo: "70% Cacau + Ao Leite + Preto Zero",
      singleImage: "/croca/embalagens/70-cacau.webp",
      tastingReason:
        "Perfil intenso de cacau que valoriza o contraste natural da fruta — perfeito para degustar sem excesso de doçura.",
      isZeroVegan: false,
    },
    "zero-vegano": {
      singleName: "Crocá Preto ou Branco Zero Açúcar & Vegano — 250 g",
      trioCombo: "Preto Zero + Branco Zero + 70% Cacau",
      singleImage: "/croca/embalagens/zero-preto.webp",
      tastingReason:
        "A mesma crocância do morango inteiro liofilizado em versão sem adição de açúcar e 100% vegetal.",
      isZeroVegan: true,
    },
  };

  const occasionSentence: Record<QuizOccasionChoice, string> = {
    "almoco-cafe":
      "Combina perfeitamente com a pausa do café ou como sobremesa leve logo depois do almoço.",
    "bolsa-trabalho":
      "Como o pacote selado de 250 g não precisa de geladeira, você leva na bolsa ou deixa na mesa do trabalho mantendo o estalo intacto.",
    "dividir-presente":
      "O formato de 250 g rende super bem para abrir na mesa, dividir em casa ou presentear com algo diferente.",
    "todos-sabores":
      "Ideal para comparar como cada cobertura transforma o contraste com o morango inteiro crocante.",
  };

  const flavorProfile = flavorMap[answers.chocolate];

  if (answers.pack === "degustacao-7") {
    return {
      headline: "Kit Degustação 7 Sabores",
      flavorSuggestion: "Todos os 7 sabores oficiais (incluindo Preto e Branco Zero Açúcar & Vegano)",
      kitName: "7 pacotes de 250 g · 1,75 kg no total",
      discountBadge: "20% OFF no Kit",
      price: "R$ 200,98",
      perPackNote: "Sai a R$ 28,71 por pacote",
      installmentNote: "Mesmo preço no Pix ou em até 5x de R$ 40,20 no cartão",
      rationale: `${flavorProfile.tastingReason} ${occasionSentence[answers.occasion]}`,
      image: "/croca/embalagens/linha-completa.webp",
      imageAlt: "Kit Degustação com os 7 sabores oficiais da Crocá",
      isZeroVegan: flavorProfile.isZeroVegan,
    };
  }

  if (answers.pack === "trio-3") {
    return {
      headline: "Kit Trio Favoritos (Leve 3)",
      flavorSuggestion: `Sugestão para o seu paladar: ${flavorProfile.trioCombo}`,
      kitName: "3 pacotes de 250 g · 750 g no total",
      discountBadge: "10% OFF no Kit",
      price: "R$ 96,90",
      perPackNote: "Sai a R$ 32,30 por pacote",
      installmentNote: "Mesmo preço no Pix ou em até 5x de R$ 19,38 no cartão",
      rationale: `${flavorProfile.tastingReason} ${occasionSentence[answers.occasion]}`,
      image: "/croca/embalagens/mix-3-sabores.webp",
      imageAlt: "Kit Trio Favoritos Crocá com 3 pacotes de 250 g",
      isZeroVegan: flavorProfile.isZeroVegan,
    };
  }

  return {
    headline: flavorProfile.singleName,
    flavorSuggestion: "Pacote individual selado de 250 g para começar pelo seu estilo",
    kitName: "1 pacote de 250 g",
    discountBadge: null,
    price: "R$ 35,89",
    perPackNote: "Pacote completo de 250 g",
    installmentNote: "Mesmo preço no Pix ou em até 5x de R$ 7,18 no cartão",
    rationale: `${flavorProfile.tastingReason} ${occasionSentence[answers.occasion]}`,
    image: flavorProfile.singleImage,
    imageAlt: `Embalagem ${flavorProfile.singleName}`,
    isZeroVegan: flavorProfile.isZeroVegan,
  };
}

export const PRESELL_FAQS = [
  {
    question: "O que é morango liofilizado?",
    answer:
      "A liofilização é um processo em baixa pressão que congela o morango inteiro e retira a água sem cozinhar nem fritar. Assim, a fruta preserva formato, cor vibrante e o azedinho natural, ganhando uma textura leve que estala na mordida — e sem precisar de geladeira.",
  },
  {
    question: "Quais sabores são zero açúcar e veganos?",
    answer:
      "A Crocá conta com duas versões dedicadas: Preto Zero Açúcar & Vegano e Branco Zero Açúcar & Vegano, ambas em pacotes selados de 250 g e pelo mesmo preço base de R$ 35,89 (com descontos progressivos nos kits).",
  },
  {
    question: "Qual o prazo de entrega e como funciona o frete grátis?",
    answer:
      "Oferecemos Correios Grátis para todo o Brasil em qualquer pedido, com despacho a partir do nosso centro de distribuição em São Paulo – SP em até 24 horas úteis após a confirmação do pagamento, sempre com código de rastreio. Quem preferir envio mais rápido pode optar por SEDEX ou Expresso no checkout.",
  },
  {
    question: "Quais as formas de pagamento e como funciona a garantia de 7 dias (CDC)?",
    answer:
      "Você paga o mesmo preço no Pix ou em até 5x no cartão de crédito (por exemplo, R$ 35,89 ou 5x de R$ 7,18 em 1 pacote). Todas as compras online contam com a garantia legal de arrependimento de 7 dias corridos após o recebimento, conforme o art. 49 do Código de Defesa do Consumidor (CDC).",
  },
] as const;

export const LEGAL_FOOTER_INFO = {
  legalName: "ANDALUZ COMÉRCIO DE ALIMENTOS LTDA",
  cnpj: "48.277.183/0001-13",
  address: "R. Visconde de Parnaíba, 79 – Brás, São Paulo – SP, 03045-000 (Centro de distribuição, sem loja física)",
  contactEmail: "contato@croca.shop",
  salesEmail: "vendas@croca.shop",
  whatsappDisplay: "(11) 91578-7024",
  whatsappHref: "https://wa.me/5511915787024",
} as const;
