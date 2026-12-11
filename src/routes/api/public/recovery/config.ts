import { createFileRoute } from "@tanstack/react-router";
import { assignVisitorGroup, buildAovKitOptions } from "@/lib/recovery/campaigns";
import { getCampaigns, getSettings } from "@/lib/recovery/store";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

export const Route = createFileRoute("/api/public/recovery/config")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const visitorId = (url.searchParams.get("visitorId") || "").trim().slice(0, 80);
        const primaryFlavor = (url.searchParams.get("flavor") || "").trim().slice(0, 40) || null;

        const settings = getSettings();
        const campaigns = getCampaigns();
        const group = visitorId ? assignVisitorGroup(visitorId, settings.controlGroupPct) : "treatment";
        const cycle6 = campaigns.find((c) => c.id === "cycle-06-aov-upsell");
        const aovKits = buildAovKitOptions(primaryFlavor, settings, cycle6?.discountPct ?? 8);

        return json({
          group,
          sessionMaxOffers: settings.sessionMaxOffers,
          minCooldownSeconds: settings.minCooldownSeconds,
          enableMobileTriggers: settings.enableMobileTriggers,
          campaigns: campaigns.map((c) => ({
            id: c.id,
            cycleNumber: c.cycleNumber,
            name: c.name,
            trigger: c.trigger,
            enabled: c.enabled,
            discountPct: c.discountPct,
            headline: c.headline,
            subheadline: c.subheadline,
            body: c.body,
            ctaLabel: c.ctaLabel,
            dismissLabel: c.dismissLabel,
            badgeText: c.badgeText,
            ttlMinutes: c.ttlMinutes,
            maxPerVisitorPerDay: c.maxPerVisitorPerDay,
            delaySeconds: c.delaySeconds,
            minCartItems: c.minCartItems,
            maxCartItems: c.maxCartItems,
            requiresProductView: c.requiresProductView,
            requiresReturningCart: c.requiresReturningCart,
            requiresNextDayReturn: c.requiresNextDayReturn,
            isAovUpsell: c.isAovUpsell,
            priority: c.priority,
          })),
          aovKits: aovKits.map((k) => ({
            id: k.id,
            name: k.name,
            subtitle: k.subtitle,
            packs: k.packs,
            totalGrams: k.totalGrams,
            items: k.items,
            regularTotalBrl: k.regularTotalBrl,
            discountPct: k.discountPct,
            finalTotalBrl: k.finalTotalBrl,
            savingsBrl: k.savingsBrl,
            inStock: k.inStock,
            badge: k.badge,
            image: k.image,
          })),
        });
      },
    },
  },
});
