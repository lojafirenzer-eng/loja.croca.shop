import { sha256Hex } from "@/lib/recovery/edge-crypto";
import { TIKTOK_PIXEL_ID } from "@/lib/tiktok-pixel";

export type TikTokEvent =
  | "ViewContent"
  | "AddToCart"
  | "InitiateCheckout"
  | "AddPaymentInfo"
  | "Purchase"
  | "CompletePayment";

export type TikTokContent = {
  content_id: string;
  content_type?: "product" | "product_group";
  content_name: string;
  price: number;
  quantity: number;
};

export type TikTokProperties = {
  currency: "BRL";
  value: number;
  contents: TikTokContent[];
};

export type TikTokIdentifiers = {
  ttclid?: string;
  ttp?: string;
  ip?: string;
  user_agent?: string;
  email?: string;
  phone?: string;
  external_id?: string;
};

export type TikTokCustomerInput = {
  email?: string | undefined;
  phone?: string | undefined;
  document?: string | undefined;
};

export function hashTikTokEmail(email?: string): string | undefined {
  const clean = String(email || "").trim().toLowerCase();
  if (!clean || !clean.includes("@")) return undefined;
  return sha256Hex(clean);
}

export function hashTikTokPhone(phone?: string): string | undefined {
  let digits = String(phone || "").replace(/\D/g, "");
  if (digits.length < 10) return undefined;
  if (!digits.startsWith("55")) digits = "55" + digits;
  return sha256Hex(`+${digits}`);
}

export function hashTikTokExternalId(document?: string): string | undefined {
  const digits = String(document || "").replace(/\D/g, "");
  if (digits.length < 6) return undefined;
  return sha256Hex(digits);
}

export function buildTikTokPayload(
  event: TikTokEvent,
  eventId: string,
  properties: TikTokProperties,
  url: string,
  user: TikTokIdentifiers,
  now = Date.now(),
) {
  return {
    event_source: "web",
    event_source_id: TIKTOK_PIXEL_ID,
    data: [{ event, event_id: eventId, event_time: Math.floor(now / 1000), user, page: { url }, properties }],
  };
}

// Token is supplied only by a server handler. Tracking failure never stops checkout.
export async function sendTikTokEvent(token: string | undefined, payload: ReturnType<typeof buildTikTokPayload>) {
  if (!token) return false;
  try {
    const response = await fetch("https://business-api.tiktok.com/open_api/v1.3/event/track/", {
      method: "POST",
      headers: { "Access-Token": token, "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(3000),
    });
    const data = (await response.json().catch(() => null)) as { code?: number } | null;
    if (!response.ok || data?.code !== 0) {
      // Never log bodies, headers, identifiers, or credentials.
      console.error("TikTok event failed", response.status, data?.code);
      return false;
    }
    return true;
  } catch {
    console.error("TikTok event unavailable");
    return false;
  }
}

export function tikTokRequestUser(request: Request, ttclid?: string, customer?: TikTokCustomerInput): TikTokIdentifiers {
  const ttp = request.headers
    .get("cookie")
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("_ttp="))
    ?.slice(5, 205);
  const ip = (request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "").split(",")[0]?.trim();
  const agent = request.headers.get("user-agent");
  const email = hashTikTokEmail(customer?.email);
  const phone = hashTikTokPhone(customer?.phone);
  const external_id = hashTikTokExternalId(customer?.document);
  return {
    ...(ttclid ? { ttclid } : {}),
    ...(ttp ? { ttp } : {}),
    ...(ip ? { ip } : {}),
    ...(agent ? { user_agent: agent } : {}),
    ...(email ? { email } : {}),
    ...(phone ? { phone } : {}),
    ...(external_id ? { external_id } : {}),
  };
}