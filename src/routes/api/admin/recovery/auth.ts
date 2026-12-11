import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  claimInitialAdminPassword,
  getAdminAuthMode,
  revokeAdminSession,
  verifyAdminPassword,
  verifyAdminRequest,
} from "@/lib/recovery/auth";

const AuthActionBody = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("setup"),
    password: z.string().min(8).max(128),
  }),
  z.object({
    action: z.literal("login"),
    password: z.string().min(1).max(128),
  }),
  z.object({
    action: z.literal("logout"),
  }),
]);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

export const Route = createFileRoute("/api/admin/recovery/auth")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        return json({
          mode: getAdminAuthMode(),
          authenticated: verifyAdminRequest(request),
        });
      },
      POST: async ({ request }) => {
        let parsed;
        try {
          parsed = AuthActionBody.safeParse(await request.json());
        } catch {
          return json({ error: "Requisição inválida." }, 400);
        }
        if (!parsed.success) {
          return json({ error: "Verifique a senha informada (mínimo de 8 caracteres para cadastro)." }, 400);
        }

        if (parsed.data.action === "logout") {
          revokeAdminSession(request);
          return json({ ok: true });
        }

        if (parsed.data.action === "setup") {
          const res = claimInitialAdminPassword(parsed.data.password);
          if (!res.ok) return json({ error: res.error }, res.status);
          return json({ ok: true, token: res.token, expiresAt: res.expiresAt, mode: getAdminAuthMode() });
        }

        const res = verifyAdminPassword(parsed.data.password);
        if (!res.ok) return json({ error: res.error }, res.status);
        return json({ ok: true, token: res.token, expiresAt: res.expiresAt, mode: getAdminAuthMode() });
      },
    },
  },
});
