// LiberPay Pix gateway adapter (pure request/response helpers + auth headers).
// Credentials are supplied exclusively from server-side payment-config.ts.

import type { LiberPayConfig } from "@/lib/payment-config";
import { phoneForGateway, screenStatus, type ChargeInput, type PricedOrder } from "@/lib/vizzionpay";

const digits = (s: string) => s.replace(/\D/g, "");
const reais = (cents: number) => Math.round(cents) / 100;

export function liberPayHeaders(config: Pick<LiberPayConfig, "clientId" | "clientSecret" | "authMode">): Record<string, string> {
  if (config.authMode === "headers") {
    return {
      "x-public-key": config.clientId,
      "x-secret-key": config.clientSecret,
    };
  }
  if (config.authMode === "client-headers") {
    return {
      "x-client-id": config.clientId,
      "x-client-secret": config.clientSecret,
    };
  }
  const rawCreds = `${config.clientId}:${config.clientSecret}`;
  const utf8 = new TextEncoder().encode(rawCreds);
  let binary = "";
  for (let i = 0; i < utf8.length; i++) {
    binary += String.fromCharCode(utf8[i]!);
  }
  const encoded = btoa(binary);
  return {
    Authorization: `Basic ${encoded}`,
  };
}

export function liberPayPixBody(
  order: PricedOrder,
  input: ChargeInput,
  identifier: string,
  callbackUrl: string | undefined,
) {
  const { customer, address, tracking = {} } = input;
  const doc = digits(customer.document);
  const utm = Object.fromEntries(
    ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]
      .filter((k) => tracking[k])
      .map((k) => [k, tracking[k]]),
  );

  return {
    amount: order.totals.total,
    amountInReais: reais(order.totals.total),
    paymentMethod: "pix",
    externalRef: identifier,
    identifier,
    ...(callbackUrl ? { postbackUrl: callbackUrl, callbackUrl } : {}),
    customer: {
      name: customer.name,
      email: customer.email,
      phone: digits(customer.phone),
      phoneFormatted: phoneForGateway(customer.phone),
      document: {
        number: doc,
        type: doc.length === 14 ? "cnpj" : "cpf",
      },
    },
    items: order.products.map((p) => ({
      title: p.name,
      externalRef: p.code,
      unitPrice: p.unit_price,
      quantity: p.quantity,
      tangible: true,
    })),
    shipping: {
      fee: order.totals.shipping,
      address: {
        street: address.street,
        streetNumber: address.number,
        complement: address.complement || undefined,
        zipCode: digits(address.zipcode),
        neighborhood: address.district,
        city: address.city,
        state: address.state.toUpperCase(),
        country: "BR",
      },
    },
    metadata: {
      provider: "Croca",
      orderId: identifier,
      ...utm,
    },
  };
}

export type ParsedLiberPayPix = {
  transactionId: string;
  pixCode: string;
  status: string;
  expiresAt: string | null;
};

export function parseLiberPayPixResponse(raw: unknown): ParsedLiberPayPix | null {
  if (!raw || typeof raw !== "object") return null;
  const root = raw as Record<string, unknown>;
  const data = (root["data"] && typeof root["data"] === "object" ? root["data"] : root) as Record<string, unknown>;
  const pixObj = (data["pix"] && typeof data["pix"] === "object" ? data["pix"] : {}) as Record<string, unknown>;

  const transactionId = String(
    data["transactionId"] ?? data["id"] ?? data["uuid"] ?? data["reference"] ?? root["transactionId"] ?? root["id"] ?? "",
  ).trim();

  const pixCode = String(
    pixObj["qrcode"] ??
      pixObj["code"] ??
      pixObj["copyPaste"] ??
      pixObj["emv"] ??
      pixObj["payload"] ??
      data["pixCode"] ??
      data["qrcode"] ??
      data["qr_code"] ??
      "",
  ).trim();

  if (!transactionId || !pixCode) return null;

  const status = screenStatus(data["transactionStatus"] ?? data["status"] ?? root["status"]);
  const rawExp = pixObj["expirationDate"] ?? pixObj["expiresAt"] ?? data["expiresAt"];
  const expiresAt = typeof rawExp === "string" ? rawExp : null;

  return { transactionId, pixCode, status, expiresAt };
}

export function liberPayStatusUrl(config: LiberPayConfig, transactionId: string): string {
  const safeId = encodeURIComponent(transactionId);
  const path = config.statusPathTemplate.includes("{id}")
    ? config.statusPathTemplate.replace("{id}", safeId)
    : `${config.statusPathTemplate.replace(/\/+$/, "")}/${safeId}`;
  return `${config.apiBaseUrl}${path}`;
}
