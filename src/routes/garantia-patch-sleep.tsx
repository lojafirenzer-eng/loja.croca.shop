import { createFileRoute } from "@tanstack/react-router";
import { pageRoute } from "@/lib/static-page";
import { storePageHead } from "@/lib/store-page-head";

export const Route = createFileRoute("/garantia-patch-sleep")({
  head: () => storePageHead("garantia-patch-sleep"),
  server: pageRoute("garantia"),
});
