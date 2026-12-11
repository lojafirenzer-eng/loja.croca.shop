import { createFileRoute } from "@tanstack/react-router";
import { pageRoute } from "@/lib/static-page";
import { storePageHead } from "@/lib/store-page-head";

export const Route = createFileRoute("/politica-de-privacidade")({
  head: () => storePageHead("politica-de-privacidade"),
  server: pageRoute("politica-de-privacidade"),
});
