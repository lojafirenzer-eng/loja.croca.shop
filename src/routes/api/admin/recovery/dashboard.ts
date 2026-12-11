import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { computeRecoveryDashboardSummary } from "@/lib/recovery/analytics";
import { verifyAdminRequest } from "@/lib/recovery/auth";
import { computeMaxAllowedDiscountPct } from "@/lib/recovery/campaigns";
import { getStoreSnapshot, updateCampaign, updateSettings } from "@/lib/recovery/store";
import type { RecoveryCycleId } from "@/lib/recovery/types";

const CYCLE_IDS = [
  "cycle-01-first-exit",
  "cycle-02-indecision",
  "cycle-03-product-abandon",
  "cycle-04-cart-abandon",
  "cycle-05-cart-return",
  "cycle-06-aov-upsell",
  "cycle-07-last-chance",
  "cycle-08-returning-day",
] as const;

const PatchBody = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("campaign"),
    id: z.enum(CYCLE_IDS),
    patch: z.object({
      enabled: z.boolean().optional(),
      discountPct: z.number().min(0).max(50).optional(),
      headline: z.string().trim().min(4).max(200).optional(),
      subheadline: z.string().trim().min(2).max(200).optional(),
      body: z.string().trim().min(4).max(320).optional(),
      ctaLabel: z.string().trim().min(2).max(60).optional(),
      dismissLabel: z.string().trim().min(2).max(80).optional(),
      badgeText: z.string().trim().min(2).max(60).optional(),
      ttlMinutes: z.number().int().min(5).max(1440).optional(),
      maxPerVisitorPerDay: z.number().int().min(1).max(5).optional(),
      delaySeconds: z.number().int().min(0).max(300).optional(),
    }),
  }),
  z.object({
    type: z.literal("settings"),
    patch: z.object({
      unitCostBrl: z.number().min(1).max(200).optional(),
      minMarginPct: z.number().min(5).max(85).optional(),
      maxDiscountPct: z.number().min(1).max(50).optional(),
      controlGroupPct: z.number().min(0).max(50).optional(),
      sessionMaxOffers: z.number().int().min(1).max(5).optional(),
      minCooldownSeconds: z.number().int().min(10).max(600).optional(),
      enableMobileTriggers: z.boolean().optional(),
    }),
  }),
]);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

function buildDashboardPayload() {
  const store = getStoreSnapshot();
  const summary = computeRecoveryDashboardSummary(
    store.campaigns,
    store.events,
    store.orders,
    store.settings,
  );
  const maxSafeDiscountPct = computeMaxAllowedDiscountPct([{ id: "croca-leite", qty: 1 }], store.settings);
  return {
    campaigns: store.campaigns,
    settings: store.settings,
    maxSafeDiscountPct,
    summary,
    recentOrders: store.orders.slice(-20).reverse(),
    recentEventsCount: store.events.length,
    activeTokensCount: store.tokens.filter((t) => !t.used && t.expiresAt > Date.now()).length,
  };
}

export const Route = createFileRoute("/api/admin/recovery/dashboard")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!verifyAdminRequest(request)) {
          return json({ error: "Não autorizado." }, 401);
        }
        return json(buildDashboardPayload());
      },
      PATCH: async ({ request }) => {
        if (!verifyAdminRequest(request)) {
          return json({ error: "Não autorizado." }, 401);
        }
        let parsed;
        try {
          parsed = PatchBody.safeParse(await request.json());
        } catch {
          return json({ error: "Alteração inválida." }, 400);
        }
        if (!parsed.success) {
          return json({ error: "Verifique os valores enviados." }, 400);
        }

        if (parsed.data.type === "campaign") {
          const cleanPatch: Parameters<typeof updateCampaign>[1] = {};
          const p = parsed.data.patch;
          if (p.enabled !== undefined) cleanPatch.enabled = p.enabled;
          if (p.discountPct !== undefined) cleanPatch.discountPct = p.discountPct;
          if (p.headline !== undefined) cleanPatch.headline = p.headline;
          if (p.subheadline !== undefined) cleanPatch.subheadline = p.subheadline;
          if (p.body !== undefined) cleanPatch.body = p.body;
          if (p.ctaLabel !== undefined) cleanPatch.ctaLabel = p.ctaLabel;
          if (p.dismissLabel !== undefined) cleanPatch.dismissLabel = p.dismissLabel;
          if (p.badgeText !== undefined) cleanPatch.badgeText = p.badgeText;
          if (p.ttlMinutes !== undefined) cleanPatch.ttlMinutes = p.ttlMinutes;
          if (p.maxPerVisitorPerDay !== undefined) cleanPatch.maxPerVisitorPerDay = p.maxPerVisitorPerDay;
          if (p.delaySeconds !== undefined) cleanPatch.delaySeconds = p.delaySeconds;

          const updated = updateCampaign(parsed.data.id as RecoveryCycleId, cleanPatch);
          if (!updated) return json({ error: "Campanha não encontrada." }, 404);
        } else {
          const cleanSettings: Parameters<typeof updateSettings>[0] = {};
          const p = parsed.data.patch;
          if (p.unitCostBrl !== undefined) cleanSettings.unitCostBrl = p.unitCostBrl;
          if (p.minMarginPct !== undefined) cleanSettings.minMarginPct = p.minMarginPct;
          if (p.maxDiscountPct !== undefined) cleanSettings.maxDiscountPct = p.maxDiscountPct;
          if (p.controlGroupPct !== undefined) cleanSettings.controlGroupPct = p.controlGroupPct;
          if (p.sessionMaxOffers !== undefined) cleanSettings.sessionMaxOffers = p.sessionMaxOffers;
          if (p.minCooldownSeconds !== undefined) cleanSettings.minCooldownSeconds = p.minCooldownSeconds;
          if (p.enableMobileTriggers !== undefined) cleanSettings.enableMobileTriggers = p.enableMobileTriggers;
          updateSettings(cleanSettings);
        }

        return json(buildDashboardPayload());
      },
    },
  },
});
