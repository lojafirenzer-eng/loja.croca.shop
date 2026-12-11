// Server-only payment gateway configuration.
// Reads credentials strictly from process.env (AI Studio Secrets) — never hardcode keys here,
// never import this module in client/browser bundles, and never log credentials.

export type PaymentProvider = "liberpay" | "vizzionpay";
export type LiberPayAuthMode = "basic" | "headers" | "client-headers";

export type VizzionPayConfig = {
  provider: "vizzionpay";
  publicKey: string;
  secretKey: string;
};

export type LiberPayConfig = {
  provider: "liberpay";
  clientId: string;
  clientSecret: string;
  apiBaseUrl: string;
  pixCreatePath: string;
  statusPathTemplate: string;
  authMode: LiberPayAuthMode;
};

export type PaymentGatewayConfig = VizzionPayConfig | LiberPayConfig;

const ALLOWED_LIBERPAY_HOSTS = new Set(["api.liberpay.pro", "app.liberpay.pro", "api.liberpay.com"]);

const PRIVATE_HOST_RE =
  /^(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|::1|\[::1\]|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+|169\.254\.\d+\.\d+|fc[0-9a-f]{2}:|fd[0-9a-f]{2}:|fe80:)$/i;

/**
 * Validates that a configured gateway base URL uses HTTPS, points to an allowlisted
 * public gateway host, and cannot target loopback, private, or metadata addresses.
 */
export function validateGatewayBaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error("URL base do gateway inválida.");
  }
  if (parsed.protocol !== "https:") {
    throw new Error("URL base do gateway deve usar HTTPS.");
  }
  const host = parsed.hostname.toLowerCase();
  if (PRIVATE_HOST_RE.test(host) || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new Error("Host do gateway não permitido.");
  }
  if (!ALLOWED_LIBERPAY_HOSTS.has(host)) {
    throw new Error("Domínio do gateway LiberPay não autorizado.");
  }
  return `${parsed.origin}${parsed.pathname.replace(/\/+$/, "")}`;
}

function sanitizePath(raw: string | undefined, fallback: string): string {
  const value = (raw || "").trim() || fallback;
  if (!value.startsWith("/") || value.includes("://") || value.includes("..")) {
    throw new Error("Caminho de endpoint do gateway inválido.");
  }
  return value;
}

function parseAuthMode(raw: string | undefined): LiberPayAuthMode {
  const mode = (raw || "").trim().toLowerCase();
  if (mode === "headers" || mode === "x-public-key") return "headers";
  if (mode === "client-headers" || mode === "client-id") return "client-headers";
  return "basic";
}

export function getPaymentGatewayConfig(
  env: Record<string, string | undefined> = typeof process !== "undefined" && process.env ? process.env : {},
): PaymentGatewayConfig | null {
  const explicit = (env["PAYMENT_PROVIDER"] || "").trim().toLowerCase();

  const liberId = (env["LIBERPAY_CLIENT_ID"] || "").trim();
  const liberSecret = (env["LIBERPAY_CLIENT_SECRET"] || "").trim();
  const vizzionPub = (env["VIZZIONPAY_PUBLIC_KEY"] || "").trim();
  const vizzionSec = (env["VIZZIONPAY_SECRET_KEY"] || "").trim();

  const useLiberPay = explicit === "liberpay" || (explicit !== "vizzionpay" && Boolean(liberId && liberSecret));

  if (useLiberPay) {
    if (!liberId || !liberSecret) return null;
    const rawBase = (env["LIBERPAY_API_BASE_URL"] || "https://api.liberpay.pro").trim();
    return {
      provider: "liberpay",
      clientId: liberId,
      clientSecret: liberSecret,
      apiBaseUrl: validateGatewayBaseUrl(rawBase),
      pixCreatePath: sanitizePath(env["LIBERPAY_PIX_PATH"], "/v1/transactions"),
      statusPathTemplate: sanitizePath(env["LIBERPAY_STATUS_PATH"], "/v1/transactions/{id}"),
      authMode: parseAuthMode(env["LIBERPAY_AUTH_MODE"]),
    };
  }

  if (vizzionPub && vizzionSec) {
    return {
      provider: "vizzionpay",
      publicKey: vizzionPub,
      secretKey: vizzionSec,
    };
  }

  return null;
}
