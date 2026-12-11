import { createFileRoute } from "@tanstack/react-router";
import { pageRoute } from "@/lib/static-page";
import { storePageHead } from "@/lib/store-page-head";

export const Route = createFileRoute("/seja-um-revendedor")({
  head: () => storePageHead("seja-um-revendedor"),
  server: pageRoute("seja-um-revendedor"),
});
