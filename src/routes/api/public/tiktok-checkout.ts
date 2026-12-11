import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { readEnv } from "@/lib/recovery/edge-crypto";
import { buildTikTokPayload, sendTikTokEvent, tikTokRequestUser } from "@/lib/tiktok-events";
// @ts-expect-error plain browser module without type declarations
import { buildOrder, findKit, normalizeCoupon } from "../../../../public/cart/cart-core.js";

const Body = z.object({
  event: z.enum(["InitiateCheckout", "AddPaymentInfo"]).optional().default("InitiateCheckout"),
  eventId: z.string().uuid(),
  method: z.enum(["pix", "card"]).optional().default("pix"),
  shippingMethod: z.enum(["correios-gratis", "sedex", "correios-expresso"]).optional(),
  items: z
    .array(
      z.object({
        id: z.string().max(120).refine((id) => Boolean(findKit(id)), "Produto inválido"),
        qty: z.number().int().min(1).max(20),
      }),
    )
    .max(10),
  coupon: z.string().max(40).nullish(),
  cep: z.string().max(12),
  ttclid: z.string().max(200),
  customer: z
    .object({
      email: z.string().max(160).optional(),
      phone: z.string().max(30).optional(),
      document: z.string().max(20).optional(),
    })
    .optional(),
});

export const Route = createFileRoute("/api/public/tiktok-checkout")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const origin = new URL(request.url).origin;
        // This public guest-checkout endpoint only accepts same-site browser calls,
        // restricts allowed funnel events, and recomputes values server-side; it cannot submit Purchases.
        if (request.headers.get("origin") !== origin) return new Response(null, { status: 403 });
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return new Response(null, { status: 400 });
        const { event, items, coupon, cep, ttclid, eventId, method, shippingMethod, customer } = parsed.data;
        const order = buildOrder(
          items,
          {
            coupon: method === "card" ? null : normalizeCoupon(coupon),
            cep: cep.replace(/\D/g, ""),
            method,
            shippingMethod: shippingMethod ?? null,
          },
          origin,
        );
        const properties = {
          currency: "BRL" as const,
          value: order.totals.total / 100,
          contents: (order.products as { code: string; name: string; unit_price: number; quantity: number }[]).map((p) => ({
            content_id: p.code,
            content_type: "product" as const,
            content_name: p.name,
            price: p.unit_price / 100,
            quantity: p.quantity,
          })),
        };
        const delivered = await sendTikTokEvent(
          readEnv("TIKTOK_ACCESS_TOKEN"),
          buildTikTokPayload(event, eventId, properties, `${origin}/checkout`, tikTokRequestUser(request, ttclid, customer)),
        );
        return Response.json({ delivered }, { headers: { "cache-control": "no-store" } });
      },
    },
  },
});