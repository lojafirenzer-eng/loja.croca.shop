import { createFileRoute } from "@tanstack/react-router";
import { pageRoute } from "@/lib/static-page";
import { storePageHead } from "@/lib/store-page-head";

export const Route = createFileRoute("/rastreio")({
  head: () => storePageHead("rastreio"),
  server: pageRoute("rastreio"),
});
