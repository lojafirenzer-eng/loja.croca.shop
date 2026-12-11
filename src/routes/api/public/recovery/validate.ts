import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { validateRecoveryToken } from "@/lib/recovery/store";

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

const ValidateBody = z.object({
  token: z.string().trim().min(6).max(120),
  method: z.enum(["pix", "card"]).optional().default("pix"),
  items: z
    .array(
      z.object({
        id: z.enum(SKU_IDS),
        qty: z.number().int().min(1).max(20),
      }),
    )
    .min(1)
    .max(10),
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

export const Route = createFileRoute("/api/public/recovery/validate")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let parsed;
        try {
          parsed = ValidateBody.safeParse(await request.json());
        } catch {
          return json({ valid: false, reason: "invalid_payload" }, 400);
        }
        if (!parsed.success) {
          return json({ valid: false, reason: "invalid_payload" }, 400);
        }

        const result = validateRecoveryToken({
          token: parsed.data.token,
          items: parsed.data.items,
          method: parsed.data.method,
        });

        if (!result.valid) {
          return json({ valid: false, reason: result.reason }, 200);
        }

        return json({
          valid: true,
          tokenId: result.promo.id,
          code: result.promo.code,
          campaignId: result.promo.campaignId,
          campaignName: result.campaign.name,
          discountPct: result.discountPct,
          discountCents: result.discountCents,
          discountBrl: Math.round(result.discountCents) / 100,
          expiresAt: result.promo.expiresAt,
          cappedByMargin: result.cappedByMargin,
        });
      },
    },
  },
});
