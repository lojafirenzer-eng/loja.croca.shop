import { createFileRoute } from "@tanstack/react-router";
import { PresellPage } from "@/components/presell/PresellPage";

export const Route = createFileRoute("/presell")({
  head: () => ({
    meta: [
      {
        title: "Crocá — O Morango que Estala por Dentro e o Chocolate que Derrete por Fora",
      },
      {
        name: "description",
        content:
          "Descubra seu sabor ideal de Crocá em 15 segundos. Morango inteiro liofilizado com chocolate em 7 sabores (250 g), a partir de R$ 35,89 com Correios Grátis para todo o Brasil.",
      },
      {
        property: "og:title",
        content: "Crocá — Descubra seu Sabor Ideal | Morango Liofilizado com Chocolate",
      },
      {
        property: "og:description",
        content:
          "Pacotes selados de 250 g em 7 sabores (incluindo 2 versões Zero Açúcar & Veganas). R$ 35,89 no Pix ou em até 5x com Correios Grátis.",
      },
    ],
  }),
  component: PresellPage,
});
