import { createFileRoute } from "@tanstack/react-router";
import { TruFruHyperDriedPage } from "@/components/trufru/TruFruHyperDriedPage";

export const Route = createFileRoute("/hyper-dried")({
  head: () => ({
    meta: [
      {
        title: "Crocá — Loja Oficial | Morango Inteiro Liofilizado com Chocolate (250 g)",
      },
      {
        name: "description",
        content:
          "Compre Crocá direto da loja oficial: morango inteiro liofilizado com chocolate em 7 sabores (250 g) por R$ 35,89, kits com até 20% OFF e Correios Grátis para todo o Brasil.",
      },
      {
        property: "og:title",
        content: "Crocá — Morango Liofilizado com Chocolate | Loja Oficial",
      },
      {
        property: "og:description",
        content:
          "7 sabores oficiais (incluindo 2 Zero Açúcar & Vegano) por R$ 35,89 no Pix ou 5x sem juros e Correios Grátis para todo o Brasil.",
      },
    ],
  }),
  component: TruFruHyperDriedPage,
});
