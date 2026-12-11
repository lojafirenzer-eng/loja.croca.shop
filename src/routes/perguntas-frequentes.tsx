import { createFileRoute } from "@tanstack/react-router";
import { pageRoute } from "@/lib/static-page";
import { storePageHead } from "@/lib/store-page-head";

export const Route = createFileRoute("/perguntas-frequentes")({
  head: () => storePageHead("perguntas-frequentes"),
  server: pageRoute("perguntas-frequentes"),
});
