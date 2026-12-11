import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { buildAovKitOptions } from "@/lib/recovery/campaigns";
import { getCampaigns, getSettings, issueRecoveryPromoToken } from "@/lib/recovery/store";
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

const SKU_IDS = [
  "croca-leite",
  "croca-branco",
  "croca-rubi",
  "croca-limao",
  "croca-70",
  "croca-zero-preto",
  "croca-zero-branco",
  "bump-1",
] as const;

const OfferBody = z.object({
  visitorId: z.string().trim().min(4).max(80),
  campaignId: z.enum(CYCLE_IDS),
  items: z
    .array(
      z.object({
        id: z.enum(SKU_IDS),
        qty: z.number().int().min(1).max(20),
      }),
    )
    .max(10)
    .optional()
    .default([]),
  aovKitId: z.string().trim().max(80).optional(),
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

export const Route = createFileRoute("/api/public/recovery/offer")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let parsed;
        try {
          parsed = OfferBody.safeParse(await request.json());
        } catch {
          return json({ error: "Solicitação inválida." }, 400);
        }
        if (!parsed.success) {
          return json({ error: "Dados da oferta inválidos." }, 400);
        }

        const { visitorId, campaignId, aovKitId } = parsed.data;
        let items: { id: string; qty: number }[] = parsed.data.items;
        let requestedDiscountPct: number | undefined;

        // If an AOV kit was chosen (Cycle 06), validate stock and server-side kit pricing.
        if (campaignId === "cycle-06-aov-upsell" && aovKitId) {
          const settings = getSettings();
          const campaign = getCampaigns().find((c) => c.id === campaignId);
          const primaryFlavor = items[0]?.id ?? "croca-leite";
          const kits = buildAovKitOptions(primaryFlavor, settings, campaign?.discountPct ?? 8);
          const matched = kits.find((k) => k.id === aovKitId && k.inStock);
          if (!matched) {
            return json({ error: "Kit indisponível no momento." }, 409);
          }
          items = matched.items.map((i) => ({ id: i.id, qty: i.qty }));
          requestedDiscountPct = matched.discountPct;
        }

        const issueParams: Parameters<typeof issueRecoveryPromoToken>[0] = {
          visitorId,
          campaignId: campaignId as RecoveryCycleId,
          items,
        };
        if (requestedDiscountPct !== undefined) {
          issueParams.requestedDiscountPct = requestedDiscountPct;
        }

        const result = issueRecoveryPromoToken(issueParams);
        if (!result.ok) {
          const status = result.reason === "frequency_cap_reached" ? 429 : 409;
          return json({ error: "Oferta indisponível no momento.", reason: result.reason }, status);
        }

        return json({
          token: result.promo.token,
          tokenId: result.promo.id,
          code: result.promo.code,
          campaignId: result.promo.campaignId,
          discountPct: result.promo.discountPct,
          expiresAt: result.promo.expiresAt,
          cappedByMargin: result.promo.cappedByMargin,
          label: `${result.campaign.name} (${result.promo.discountPct}% OFF)`,
          items,
        });
      },
    },
  },
});
