import { createFileRoute } from "@tanstack/react-router";
import { pageRoute } from "@/lib/static-page";
import { storePageHead } from "@/lib/store-page-head";

export const Route = createFileRoute("/politicas-de-privacidade")({
  head: () => storePageHead("politicas-de-privacidade"),
  server: pageRoute("politica-de-privacidade"),
});
