import { describe, expect, it } from "vitest";
import { getPaymentGatewayConfig, validateGatewayBaseUrl } from "@/lib/payment-config";
import { liberPayHeaders, liberPayPixBody, liberPayStatusUrl, parseLiberPayPixResponse } from "@/lib/liberpay";
import type { ChargeInput, PricedOrder } from "@/lib/vizzionpay";

describe("payment-config", () => {
  it("returns null when no credentials are configured", () => {
    expect(getPaymentGatewayConfig({})).toBeNull();
  });

  it("auto-selects LiberPay when LIBERPAY_CLIENT_ID and LIBERPAY_CLIENT_SECRET are set", () => {
    const cfg = getPaymentGatewayConfig({
      LIBERPAY_CLIENT_ID: "test_client_id",
      LIBERPAY_CLIENT_SECRET: "test_client_secret",
    });
    expect(cfg).toEqual({
      provider: "liberpay",
      clientId: "test_client_id",
      clientSecret: "test_client_secret",
      apiBaseUrl: "https://api.liberpay.pro",
      pixCreatePath: "/v1/transactions",
      statusPathTemplate: "/v1/transactions/{id}",
      authMode: "basic",
    });
  });

  it("honors explicit PAYMENT_PROVIDER=vizzionpay even when LiberPay keys exist", () => {
    const cfg = getPaymentGatewayConfig({
      PAYMENT_PROVIDER: "vizzionpay",
      LIBERPAY_CLIENT_ID: "test_client_id",
      LIBERPAY_CLIENT_SECRET: "test_client_secret",
      VIZZIONPAY_PUBLIC_KEY: "vizz_pub",
      VIZZIONPAY_SECRET_KEY: "vizz_sec",
    });
    expect(cfg).toEqual({
      provider: "vizzionpay",
      publicKey: "vizz_pub",
      secretKey: "vizz_sec",
    });
  });

  it("falls back to VizzionPay when only VizzionPay keys are set", () => {
    const cfg = getPaymentGatewayConfig({
      VIZZIONPAY_PUBLIC_KEY: "vizz_pub",
      VIZZIONPAY_SECRET_KEY: "vizz_sec",
    });
    expect(cfg?.provider).toBe("vizzionpay");
  });

  it("validates allowed HTTPS LiberPay base URLs and blocks SSRF/unsafe URLs", () => {
    expect(validateGatewayBaseUrl("https://api.liberpay.pro/")).toBe("https://api.liberpay.pro");
    expect(validateGatewayBaseUrl("https://app.liberpay.pro/api")).toBe("https://app.liberpay.pro/api");

    expect(() => validateGatewayBaseUrl("http://api.liberpay.pro")).toThrow();
    expect(() => validateGatewayBaseUrl("https://localhost:3000")).toThrow();
    expect(() => validateGatewayBaseUrl("https://127.0.0.1")).toThrow();
    expect(() => validateGatewayBaseUrl("https://169.254.169.254/latest")).toThrow();
    expect(() => validateGatewayBaseUrl("https://10.0.0.1")).toThrow();
    expect(() => validateGatewayBaseUrl("https://evil.example.com")).toThrow();
  });

  it("rejects path traversal or protocol injection in configured paths", () => {
    expect(() =>
      getPaymentGatewayConfig({
        LIBERPAY_CLIENT_ID: "id",
        LIBERPAY_CLIENT_SECRET: "sec",
        LIBERPAY_PIX_PATH: "/v1/../secret",
      }),
    ).toThrow();
    expect(() =>
      getPaymentGatewayConfig({
        LIBERPAY_CLIENT_ID: "id",
        LIBERPAY_CLIENT_SECRET: "sec",
        LIBERPAY_PIX_PATH: "https://evil.example.com/pay",
      }),
    ).toThrow();
  });
});

describe("liberpay adapter", () => {
  it("builds Basic, public/secret header, and client-id/secret auth headers", () => {
    const basic = liberPayHeaders({ clientId: "user_1", clientSecret: "sec_1", authMode: "basic" });
    expect(basic["Authorization"]).toBe(`Basic ${Buffer.from("user_1:sec_1", "utf8").toString("base64")}`);

    const pubSec = liberPayHeaders({ clientId: "user_1", clientSecret: "sec_1", authMode: "headers" });
    expect(pubSec).toEqual({ "x-public-key": "user_1", "x-secret-key": "sec_1" });

    const clientHdrs = liberPayHeaders({ clientId: "user_1", clientSecret: "sec_1", authMode: "client-headers" });
    expect(clientHdrs).toEqual({ "x-client-id": "user_1", "x-client-secret": "sec_1" });
  });

  it("builds a complete Pix charge body from server-priced order", () => {
    const order: PricedOrder = {
      products: [{ code: "croca-leite", name: "Crocá Ao Leite 250g", unit_price: 3589, quantity: 2 }],
      totals: { products: 7178, shipping: 0, discount: 0, total: 7178, currency: "BRL" },
    };
    const input: ChargeInput = {
      customer: {
        name: "Maria Silva",
        email: "maria@example.com",
        document: "123.456.789-01",
        phone: "(11) 99999-8888",
      },
      address: {
        zipcode: "01310-100",
        street: "Av. Paulista",
        number: "1000",
        complement: "Apto 42",
        district: "Bela Vista",
        city: "São Paulo",
        state: "sp",
      },
      tracking: { utm_source: "tiktok", ignored_key: "nope" },
    };

    const body = liberPayPixBody(order, input, "PS12345", "https://loja.example.com/api/public/vizzionpay-webhook");
    expect(body.amount).toBe(7178);
    expect(body.amountInReais).toBe(71.78);
    expect(body.paymentMethod).toBe("pix");
    expect(body.customer.document).toEqual({ number: "12345678901", type: "cpf" });
    expect(body.shipping.address.state).toBe("SP");
    expect(body.metadata).toEqual({ provider: "Croca", orderId: "PS12345", utm_source: "tiktok" });
  });

  it("parses common LiberPay Pix response shapes", () => {
    expect(
      parseLiberPayPixResponse({
        data: {
          id: "tx_999",
          status: "waiting_payment",
          pix: { qrcode: "000201010212...", expirationDate: "2026-12-01T00:00:00Z" },
        },
      }),
    ).toEqual({
      transactionId: "tx_999",
      pixCode: "000201010212...",
      status: "PENDING",
      expiresAt: "2026-12-01T00:00:00Z",
    });

    expect(parseLiberPayPixResponse({ id: "tx_missing_code" })).toBeNull();
  });

  it("builds safe URL-encoded status URLs", () => {
    const cfg = getPaymentGatewayConfig({
      LIBERPAY_CLIENT_ID: "id",
      LIBERPAY_CLIENT_SECRET: "sec",
      LIBERPAY_STATUS_PATH: "/v1/transactions/{id}",
    });
    if (!cfg || cfg.provider !== "liberpay") throw new Error("expected liberpay");
    expect(liberPayStatusUrl(cfg, "tx_abc-123")).toBe("https://api.liberpay.pro/v1/transactions/tx_abc-123");
  });
});
