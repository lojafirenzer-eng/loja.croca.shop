import { createFileRoute } from "@tanstack/react-router";
import { pageRoute } from "@/lib/static-page";
import { storePageHead } from "@/lib/store-page-head";

export const Route = createFileRoute("/seja-uma-influencer")({
  head: () => storePageHead("seja-uma-influencer"),
  server: pageRoute("seja-uma-influencer"),
});
