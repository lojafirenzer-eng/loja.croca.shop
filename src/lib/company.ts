// Identificação institucional e canais oficiais de atendimento e privacidade (LGPD) da Crocá.
// Fonte única reutilizada no cabeçalho, rodapé, páginas institucionais, políticas e checkout.

export const COMPANY_INFO = {
  brandName: "Crocá",
  legalName: "ANDALUZ COMÉRCIO DE ALIMENTOS LTDA",
  cnpj: "48.277.183/0001-13",
  cnpjFormatted: "CNPJ: 48.277.183/0001-13",
  salesPhone: "(11) 91578-7024",
  salesPhoneHref: "tel:+5511915787024",
  landlinePhone: "(11) 3271-5444",
  landlinePhoneHref: "tel:+551132715444",
  supportEmail: "contato@croca.shop",
  salesEmail: "vendas@croca.shop",
  adminEmail: "contato@croca.shop",
  privacyEmail: "privacidade@croca.shop",
  dpoLabel: "Encarregado pelo Tratamento de Dados (DPO)",
  distributionLabel: "Centro de distribuição operacional",
  districtLabel: "Zona Cerealista — São Paulo, SP",
  streetAddress: "R. Visconde de Parnaíba, 79 – Brás, São Paulo – SP, CEP 03045-000",
  physicalStoreNote: "Operação exclusivamente online (sem atendimento presencial no endereço)",
  address: "R. Visconde de Parnaíba, 79 – Brás, São Paulo – SP, CEP 03045-000",
  supportHours: "Segunda a sexta-feira, das 9h às 18h (exceto feriados)",
  paymentBrands: ["Visa", "Mastercard", "Elo", "American Express", "Hipercard"],
  shippingRuleShort: "Envio econômico gratuito pelos Correios para todo o Brasil",
  shippingRuleFull:
    "Envio econômico gratuito pelos Correios (11 a 14 dias úteis) para todo o Brasil, além das opções pagas Correios SEDEX (R$ 25,45) e Correios Expresso (R$ 27,36) selecionáveis no checkout.",
  dispatchRule: "Postagem a partir de São Paulo – SP em até 24 horas úteis após a confirmação do pagamento.",
} as const;

export interface BrandPillar {
  num: string;
  tag: string;
  title: string;
  description: string;
}

export const BRAND_TRANSPARENCY_PILLARS: BrandPillar[] = [
  {
    num: "01",
    tag: "Processo alimentar",
    title: "Morango inteiro liofilizado com cobertura de chocolate",
    description:
      "A liofilização remove a água da fruta em baixa pressão e baixa temperatura, preservando o formato e a textura crocante antes da cobertura em 7 versões.",
  },
  {
    num: "02",
    tag: "Rotulagem conforme",
    title: "Informações claras na embalagem de cada lote",
    description:
      "Cada embalagem stand-up selada de 250 g traz peso líquido, lista de ingredientes, tabela nutricional, alertas de alergênicos, lote, validade e instruções de conservação.",
  },
  {
    num: "03",
    tag: "Direitos do consumidor",
    title: "Envio rastreável e devolução prevista em lei",
    description:
      "Postagem em até 24 horas úteis de São Paulo – SP com código de rastreamento dos Correios e direito de arrependimento em até 7 dias corridos após o recebimento (Art. 49 do CDC).",
  },
];
