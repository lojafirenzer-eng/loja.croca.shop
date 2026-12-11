import { afterEach, describe, expect, it, vi } from "vitest";
import { buildTikTokPayload, hashTikTokEmail, hashTikTokPhone, sendTikTokEvent, tikTokRequestUser } from "@/lib/tiktok-events";
import { identifyTikTokBrowser, trackCardPaid, trackPixGenerated, trackTikTokBrowser } from "@/lib/tiktok-tracking";

const properties = { currency: "BRL" as const, value: 82.45, contents: [{ content_id: "kit-1", content_name: "PatchSleep", price: 97, quantity: 1 }] };
afterEach(() => { vi.unstubAllGlobals(); });

describe("TikTok checkout events", () => {
  it("sends InitiateCheckout with the same browser/server event id", () => {
    const track = vi.fn();
    vi.stubGlobal("window", { ttq: { track } });
    trackTikTokBrowser("InitiateCheckout", "entry-1", properties);
    const payload = buildTikTokPayload("InitiateCheckout", "entry-1", properties, "https://store.example/checkout", {}, 100000);
    expect(track).toHaveBeenCalledWith("InitiateCheckout", properties, { event_id: "entry-1" });
    expect(payload.data[0]?.event).toBe("InitiateCheckout");
    expect(payload.data[0]?.event_id).toBe("entry-1");
    expect(payload.data[0]?.event_time).toBe(100);
  });
  it("sends AddPaymentInfo with deduplicated event_id and content_type", () => {
    const track = vi.fn();
    vi.stubGlobal("window", { ttq: { track } });
    const props = {
      currency: "BRL" as const,
      value: 107.67,
      contents: [{ content_id: "croca-leite", content_type: "product" as const, content_name: "Crocá (Ao Leite · 250 g)", price: 35.89, quantity: 3 }],
    };
    trackTikTokBrowser("AddPaymentInfo", "payinfo-1", props);
    const payload = buildTikTokPayload("AddPaymentInfo", "payinfo-1", props, "https://store.example/checkout", {});
    expect(track).toHaveBeenCalledWith("AddPaymentInfo", props, { event_id: "payinfo-1" });
    expect(payload.data[0]?.event).toBe("AddPaymentInfo");
    expect(payload.data[0]?.properties.contents[0]?.content_type).toBe("product");
  });
  it("sends Purchase as soon as a Pix is generated, using the transaction for deduplication", () => {
    const track = vi.fn();
    vi.stubGlobal("window", { ttq: { track } });
    trackPixGenerated({ transaction: "tx-1", pix: "pix-code", amount: 82.45 }, properties);
    expect(track).toHaveBeenCalledWith("Purchase", properties, { event_id: "pix-tx-1" });
    const payload = buildTikTokPayload("Purchase", "pix-tx-1", properties, "https://store.example/checkout", {});
    expect(payload.data[0]?.event).toBe("Purchase");
    expect(payload.data[0]?.properties.value).toBe(82.45);
  });
  it("sends Purchase when a card payment is confirmed", () => {
    const track = vi.fn();
    vi.stubGlobal("window", { ttq: { track } });
    trackCardPaid({ transaction: "card-tx-9", code: "PS999", amount: 119.45 }, properties);
    expect(track).toHaveBeenCalledWith("Purchase", { ...properties, value: 119.45 }, { event_id: "card-card-tx-9" });
  });
  it("hashes email and phone with SHA-256 for TikTok Advanced Matching", async () => {
    const identify = vi.fn();
    vi.stubGlobal("window", { ttq: { identify } });
    await identifyTikTokBrowser({ email: " Maria@Exemplo.com ", phone: "(11) 98888-7777" });
    expect(identify).toHaveBeenCalledWith({
      email: hashTikTokEmail("maria@exemplo.com"),
      phone_number: hashTikTokPhone("11988887777"),
    });
    const req = new Request("https://store.example/api/public/payment", {
      headers: { "user-agent": "Vitest", cookie: "_ttp=ttp-abc" },
    });
    const user = tikTokRequestUser(req, "click-1", { email: "maria@exemplo.com", phone: "(11) 98888-7777" });
    expect(user.email).toMatch(/^[a-f0-9]{64}$/);
    expect(user.phone).toMatch(/^[a-f0-9]{64}$/);
    expect(user.ttp).toBe("ttp-abc");
  });
  it("does not send Purchase when Pix generation fails", () => {
    const track = vi.fn();
    vi.stubGlobal("window", { ttq: { track } });
    trackPixGenerated({ transaction: "tx-no-pix", amount: 82.45 }, properties);
    expect(track).not.toHaveBeenCalled();
  });
  it("never interrupts checkout when TikTok is unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Unavailable")));
    expect(await sendTikTokEvent("test-only", buildTikTokPayload("Purchase", "pix-tx-1", properties, "https://store.example/checkout", {}))).toBe(false);
  });
  it("checks TikTok's response code even on HTTP success", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ code: 40002 }), { status: 200 })));
    expect(await sendTikTokEvent("test-only", buildTikTokPayload("Purchase", "pix-tx-1", properties, "https://store.example/checkout", {}))).toBe(false);
  });
});