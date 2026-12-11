import { hashPasswordEdge, randomHex, readEnv, timingSafeEqualStrings } from "./edge-crypto";
import { getAdminAuthRecord, setAdminAuthRecord } from "./store";

const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const activeSessions = new Map<string, { expiresAt: number }>();

export type AdminAuthMode = "env_configured" | "setup_required" | "password_configured";

export function getAdminAuthMode(): AdminAuthMode {
  const envPass = readEnv("RECOVERY_ADMIN_PASSCODE")?.trim();
  if (envPass && envPass.length >= 6) return "env_configured";
  return getAdminAuthRecord() ? "password_configured" : "setup_required";
}

function hashPassword(password: string, salt: string): string {
  return hashPasswordEdge(password, salt);
}

function safeEqualStrings(a: string, b: string): boolean {
  return timingSafeEqualStrings(a, b);
}

export function claimInitialAdminPassword(password: string): { ok: true; token: string; expiresAt: number } | { ok: false; status: number; error: string } {
  const mode = getAdminAuthMode();
  if (mode !== "setup_required") {
    return { ok: false, status: 409, error: "A senha de administrador já foi configurada." };
  }
  const trimmed = password.trim();
  if (trimmed.length < 8 || trimmed.length > 128) {
    return { ok: false, status: 400, error: "Escolha uma senha com 8 a 128 caracteres." };
  }
  const salt = randomHex(16);
  const passwordHash = hashPassword(trimmed, salt);
  setAdminAuthRecord({ passwordHash, salt, claimedAt: Date.now() });
  const session = issueAdminSession();
  return { ok: true, ...session };
}

export function verifyAdminPassword(password: string): { ok: true; token: string; expiresAt: number } | { ok: false; status: number; error: string } {
  const mode = getAdminAuthMode();
  if (mode === "setup_required") {
    return { ok: false, status: 409, error: "Configure a senha de administrador antes de entrar." };
  }

  const trimmed = password.trim();
  if (!trimmed) {
    return { ok: false, status: 401, error: "Senha inválida." };
  }

  if (mode === "env_configured") {
    const envPass = readEnv("RECOVERY_ADMIN_PASSCODE")?.trim() ?? "";
    if (!safeEqualStrings(trimmed, envPass)) {
      return { ok: false, status: 401, error: "Senha de administrador incorreta." };
    }
    return { ok: true, ...issueAdminSession() };
  }

  const stored = getAdminAuthRecord();
  if (!stored) {
    return { ok: false, status: 409, error: "Configure a senha de administrador antes de entrar." };
  }
  const computed = hashPassword(trimmed, stored.salt);
  if (!safeEqualStrings(computed, stored.passwordHash)) {
    return { ok: false, status: 401, error: "Senha de administrador incorreta." };
  }
  return { ok: true, ...issueAdminSession() };
}

function issueAdminSession(): { token: string; expiresAt: number } {
  pruneExpiredSessions();
  const token = randomHex(32);
  const expiresAt = Date.now() + SESSION_TTL_MS;
  activeSessions.set(token, { expiresAt });
  return { token, expiresAt };
}

function pruneExpiredSessions(): void {
  const now = Date.now();
  for (const [token, session] of activeSessions.entries()) {
    if (session.expiresAt <= now) {
      activeSessions.delete(token);
    }
  }
}

export function extractBearerToken(request: Request): string | null {
  const header = request.headers.get("authorization") || "";
  const match = /^Bearer\s+([A-Za-z0-9_-]{32,128})$/.exec(header.trim());
  return match?.[1] ?? null;
}

export function verifyAdminRequest(request: Request): boolean {
  const token = extractBearerToken(request);
  if (!token) return false;
  const session = activeSessions.get(token);
  if (!session) return false;
  if (session.expiresAt <= Date.now()) {
    activeSessions.delete(token);
    return false;
  }
  return true;
}

export function revokeAdminSession(request: Request): void {
  const token = extractBearerToken(request);
  if (token) activeSessions.delete(token);
}

export function clearAdminSessionsForTests(): void {
  activeSessions.clear();
}
