import { createFileRoute } from "@tanstack/react-router";
import { pageRoute } from "@/lib/static-page";
import { storePageHead } from "@/lib/store-page-head";

export const Route = createFileRoute("/termos-e-condicoes")({
  head: () => storePageHead("termos-e-condicoes"),
  server: pageRoute("termos-e-condicoes"),
});
