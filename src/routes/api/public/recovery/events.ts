import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { recordRecoveryEvent } from "@/lib/recovery/store";
import type { RecoveryCycleId, RecoveryEventName } from "@/lib/recovery/types";

const EVENT_NAMES = [
  "exit_intent_detected",
  "offer_impression",
  "offer_accepted",
  "offer_rejected",
  "discount_applied",
  "checkout_redirected",
  "checkout_started",
  "purchase_completed",
] as const;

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

const EventBody = z.object({
  event: z.enum(EVENT_NAMES),
  visitorId: z.string().trim().min(4).max(80),
  sessionId: z.string().trim().min(4).max(80),
  campaignId: z.enum(CYCLE_IDS).nullish(),
  tokenId: z.string().trim().max(80).nullish(),
  orderId: z.string().trim().max(80).nullish(),
  transactionId: z.string().trim().max(80).nullish(),
  cartValueBrl: z.number().min(0).max(50000).optional().default(0),
  discountBrl: z.number().min(0).max(10000).optional().default(0),
  itemCount: z.number().int().min(0).max(50).optional().default(0),
  device: z.enum(["mobile", "desktop"]).optional().default("desktop"),
  path: z.string().trim().max(120).optional().default("/"),
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

export const Route = createFileRoute("/api/public/recovery/events")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let parsed;
        try {
          parsed = EventBody.safeParse(await request.json());
        } catch {
          return json({ error: "Evento inválido." }, 400);
        }
        if (!parsed.success) {
          return json({ error: "Dados do evento inválidos." }, 400);
        }

        // purchase_completed is attributed server-side on payment confirmation; reject unverified client spoofing.
        if (parsed.data.event === "purchase_completed") {
          return json({ ok: true, ignored: "server_attributed_only" }, 202);
        }

        const saved = recordRecoveryEvent({
          event: parsed.data.event as RecoveryEventName,
          visitorId: parsed.data.visitorId,
          sessionId: parsed.data.sessionId,
          campaignId: (parsed.data.campaignId ?? null) as RecoveryCycleId | null,
          tokenId: parsed.data.tokenId ?? null,
          orderId: parsed.data.orderId ?? null,
          transactionId: parsed.data.transactionId ?? null,
          cartValueBrl: parsed.data.cartValueBrl,
          discountBrl: parsed.data.discountBrl,
          itemCount: parsed.data.itemCount,
          device: parsed.data.device,
          path: parsed.data.path,
        });

        return json({ ok: true, id: saved.id, group: saved.group });
      },
    },
  },
});
