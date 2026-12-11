const CONTENT = {
  index: [
    "Crocá — Morango Liofilizado com Chocolate | Loja Oficial",
    "Morango inteiro liofilizado com cobertura de chocolate em 7 sabores (250 g). Preço transparente de R$ 35,89, envio pelos Correios e atendimento oficial.",
  ],
  garantia: [
    "Política de Reembolso, Trocas e Devoluções | Crocá",
    "Consulte as regras de devolução em até 7 dias corridos (Art. 49 do CDC), trocas por avaria e prazos de estorno da Andaluz Comércio de Alimentos Ltda.",
  ],
  "garantia-gummy": [
    "Política de Reembolso, Trocas e Devoluções | Crocá",
    "Consulte as condições de troca, devolução e reembolso de pedidos realizados na loja oficial Crocá.",
  ],
  "garantia-patch-sleep": [
    "Política de Reembolso, Trocas e Devoluções | Crocá",
    "Saiba como solicitar atendimento, trocas, devoluções e reembolsos na loja oficial Crocá.",
  ],
  "aviso-legal": [
    "Aviso Legal e Identificação Institucional | Crocá",
    "Informações legais, dados cadastrais da Andaluz Comércio de Alimentos Ltda, canais oficiais e esclarecimentos sobre rotulagem dos produtos Crocá.",
  ],
  "perguntas-frequentes": [
    "Dúvidas Frequentes | Crocá",
    "Respostas objetivas sobre o processo de liofilização, conservação, ingredientes, formas de pagamento, prazos dos Correios e devoluções.",
  ],
  "politica-de-privacidade": [
    "Política de Privacidade e Proteção de Dados (LGPD) | Crocá",
    "Saiba como a Andaluz Comércio de Alimentos Ltda coleta, utiliza e protege seus dados pessoais conforme a Lei nº 13.709/2018 (LGPD).",
  ],
  "politicas-de-privacidade": [
    "Política de Privacidade e Proteção de Dados (LGPD) | Crocá",
    "Consulte a Política de Privacidade e o canal do Encarregado de Dados (DPO) da loja oficial Crocá.",
  ],
  rastreio: [
    "Rastrear Pedido | Crocá",
    "Consulte o andamento da entrega do seu pedido Crocá utilizando o código de rastreamento dos Correios enviado por e-mail.",
  ],
  "seja-um-revendedor": [
    "Atendimento para Revendedores e Lojistas | Crocá",
    "Informações comerciais para empórios, cafeterias e varejistas interessados em revender os produtos da linha Crocá.",
  ],
  "seja-uma-influencer": [
    "Parcerias de Conteúdo e Imprensa | Crocá",
    "Canal oficial da Crocá para criadores de conteúdo, gastronomia e solicitações de imprensa.",
  ],
  "termos-e-condicoes": [
    "Termos de Uso e Condições de Compra | Crocá",
    "Leia os Termos de Uso, condições de pagamento, envio, responsabilidades e direitos do consumidor na loja oficial Crocá.",
  ],
  fallback: [
    "Crocá — Morango Liofilizado com Chocolate | Loja Oficial",
    "Conheça os 7 sabores de morango inteiro liofilizado com chocolate da Crocá, com envio rastreável de São Paulo para todo o Brasil.",
  ],
} as const;

export function storePageHead(page: keyof typeof CONTENT) {
  const [title, description] = CONTENT[page];
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "/croca/editorial-hero.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: "/croca/editorial-hero.jpg" },
    ],
  };
}
