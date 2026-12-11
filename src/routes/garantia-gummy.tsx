import { createFileRoute } from "@tanstack/react-router";
import { pageRoute } from "@/lib/static-page";
import { storePageHead } from "@/lib/store-page-head";

export const Route = createFileRoute("/garantia-gummy")({
  head: () => storePageHead("garantia-gummy"),
  server: pageRoute("garantia"),
});
