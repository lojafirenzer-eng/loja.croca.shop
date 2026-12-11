import type { TikTokEvent, TikTokProperties } from "@/lib/tiktok-events";

type TtqApi = {
  track?: (event: string, properties: TikTokProperties, options: { event_id: string }) => void;
  identify?: (user: { email?: string; phone_number?: string; external_id?: string }) => void;
};

function getTtq(): TtqApi | undefined {
  return (window as unknown as { ttq?: TtqApi }).ttq;
}

export function tikTokClickId() {
  try {
    return sessionStorage.getItem("ps-tiktok-ttclid") || "";
  } catch {
    return "";
  }
}

async function sha256Browser(input: string): Promise<string | undefined> {
  try {
    if (!globalThis.crypto?.subtle) return undefined;
    const buf = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  } catch {
    return undefined;
  }
}

// TikTok Advanced Matching: hashes PII with SHA-256 before calling ttq.identify().
export async function identifyTikTokBrowser(customer: {
  email?: string | undefined;
  phone?: string | undefined;
  externalId?: string | undefined;
}) {
  const ttq = getTtq();
  if (!ttq?.identify) return;
  const cleanEmail = String(customer.email || "").trim().toLowerCase();
  let cleanPhone = String(customer.phone || "").replace(/\D/g, "");
  if (cleanPhone.length >= 10 && !cleanPhone.startsWith("55")) cleanPhone = "55" + cleanPhone;
  const cleanId = String(customer.externalId || "").replace(/\D/g, "");

  const [email, phone_number, external_id] = await Promise.all([
    cleanEmail.includes("@") ? sha256Browser(cleanEmail) : Promise.resolve(undefined),
    cleanPhone.length >= 12 ? sha256Browser(`+${cleanPhone}`) : Promise.resolve(undefined),
    cleanId.length >= 6 ? sha256Browser(cleanId) : Promise.resolve(undefined),
  ]);

  const payload: { email?: string; phone_number?: string; external_id?: string } = {};
  if (email) payload.email = email;
  if (phone_number) payload.phone_number = phone_number;
  if (external_id) payload.external_id = external_id;
  if (Object.keys(payload).length > 0) ttq.identify(payload);
}

export function trackTikTokBrowser(event: TikTokEvent, eventId: string, properties: TikTokProperties) {
  getTtq()?.track?.(event, properties, { event_id: eventId });
}

export function trackPixGenerated(result: { transaction?: string; pix?: string; amount?: number }, properties: TikTokProperties) {
  if (!result.transaction || !result.pix || typeof result.amount !== "number") return;
  trackTikTokBrowser("Purchase", `pix-${result.transaction}`, { ...properties, value: result.amount });
}

export function trackCardPaid(result: { transaction?: string | null; code?: string; amount?: number }, properties: TikTokProperties) {
  const id = result.transaction || result.code;
  if (!id || typeof result.amount !== "number") return;
  trackTikTokBrowser("Purchase", `card-${id}`, { ...properties, value: result.amount });
}