import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
  Zap,
} from "lucide-react";
import type {
  AttributedOrderRecord,
  RecoveryCampaign,
  RecoveryDashboardSummary,
  RecoverySettings,
} from "@/lib/recovery/types";

export const Route = createFileRoute("/admin/recuperacao")({
  head: () => ({
    meta: [
      { title: "Painel de Recuperação & Exit Intent | Crocá" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: RecoveryAdminPage,
});

type AuthMode = "loading" | "env_configured" | "setup_required" | "password_configured";
type TabKey = "overview" | "campaigns" | "settings";

interface DashboardResponse {
  campaigns: RecoveryCampaign[];
  settings: RecoverySettings;
  maxSafeDiscountPct: number;
  summary: RecoveryDashboardSummary;
  recentOrders: AttributedOrderRecord[];
  recentEventsCount: number;
  activeTokensCount: number;
}

function brl(value: number): string {
  return (
    "R$ " +
    Number(value || 0)
      .toFixed(2)
      .replace(".", ",")
      .replace(/\B(?=(\d{3})+(?!\d))/g, ".")
  );
}

function pctText(value: number): string {
  return `${Number(value || 0).toFixed(1).replace(".", ",")}%`;
}

const TRIGGER_LABELS: Record<string, string> = {
  exit_intent: "Saída da página (desktop/mobile)",
  indecision_40s: "Indecisão por tempo sem adicionar",
  product_abandon: "Visualizou produto e tentou sair",
  cart_abandon: "Carrinho com item + saída",
  cart_return: "Retorno ao carrinho abandonado",
  single_pack_cart: "Carrinho com 1 pacote (250 g)",
  last_chance_return: "Retorno sem concluir compra",
  returning_next_day: "Retorno em outro dia sem compra",
};

function RecoveryAdminPage() {
  // Admin Bearer token is held strictly in React state (never localStorage or sessionStorage).
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode>("loading");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [tab, setTab] = useState<TabKey>("overview");
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftCampaign, setDraftCampaign] = useState<RecoveryCampaign | null>(null);
  const [draftSettings, setDraftSettings] = useState<RecoverySettings | null>(null);

  useEffect(() => {
    void fetch("/api/admin/recovery/auth")
      .then((r) => r.json())
      .then((res) => {
        if (res?.mode) setAuthMode(res.mode as AuthMode);
        else setAuthMode("password_configured");
      })
      .catch(() => setAuthMode("password_configured"));
  }, []);

  const fetchDashboard = useCallback(async (token: string) => {
    setLoadingData(true);
    setSaveError("");
    try {
      const res = await fetch("/api/admin/recovery/dashboard", {
        headers: { authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        setAuthToken(null);
        setData(null);
        return;
      }
      const payload = (await res.json()) as DashboardResponse;
      setData(payload);
      setDraftSettings(payload.settings);
    } catch {
      setSaveError("Não foi possível carregar os dados do painel.");
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (authToken) {
      void fetchDashboard(authToken);
    }
  }, [authToken, fetchDashboard]);

  async function handleAuthSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthError("");
    if (authMode === "setup_required" && password !== confirmPassword) {
      setAuthError("As senhas não coincidem.");
      return;
    }
    setAuthSubmitting(true);
    try {
      const action = authMode === "setup_required" ? "setup" : "login";
      const res = await fetch("/api/admin/recovery/auth", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action, password }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.token) {
        setAuthError(body.error || "Não foi possível autenticar.");
        return;
      }
      setAuthToken(String(body.token));
      setPassword("");
      setConfirmPassword("");
      if (body.mode) setAuthMode(body.mode as AuthMode);
    } catch {
      setAuthError("Erro de conexão ao validar acesso.");
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handleLogout() {
    if (authToken) {
      await fetch("/api/admin/recovery/auth", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ action: "logout" }),
      }).catch(() => {});
    }
    setAuthToken(null);
    setData(null);
    setEditingId(null);
    setDraftCampaign(null);
  }

  async function patchDashboard(body: unknown, okMsg: string) {
    if (!authToken) return;
    setSaveError("");
    setSaveMessage("");
    try {
      const res = await fetch("/api/admin/recovery/dashboard", {
        method: "PATCH",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(body),
      });
      if (res.status === 401) {
        setAuthToken(null);
        return;
      }
      const next = (await res.json()) as DashboardResponse & { error?: string };
      if (!res.ok) {
        setSaveError(next.error || "Não foi possível salvar as alterações.");
        return;
      }
      setData(next);
      setDraftSettings(next.settings);
      setSaveMessage(okMsg);
      window.setTimeout(() => setSaveMessage(""), 3500);
    } catch {
      setSaveError("Falha de comunicação ao salvar.");
    }
  }

  async function toggleCampaign(c: RecoveryCampaign) {
    await patchDashboard(
      { type: "campaign", id: c.id, patch: { enabled: !c.enabled } },
      `Ciclo 0${c.cycleNumber} ${!c.enabled ? "ativado" : "desativado"}.`,
    );
  }

  async function saveCampaignDraft(e: FormEvent) {
    e.preventDefault();
    if (!draftCampaign) return;
    await patchDashboard(
      {
        type: "campaign",
        id: draftCampaign.id,
        patch: {
          enabled: draftCampaign.enabled,
          discountPct: Number(draftCampaign.discountPct),
          headline: draftCampaign.headline,
          subheadline: draftCampaign.subheadline,
          body: draftCampaign.body,
          ctaLabel: draftCampaign.ctaLabel,
          dismissLabel: draftCampaign.dismissLabel,
          badgeText: draftCampaign.badgeText,
          ttlMinutes: Number(draftCampaign.ttlMinutes),
          maxPerVisitorPerDay: Number(draftCampaign.maxPerVisitorPerDay),
          delaySeconds: Number(draftCampaign.delaySeconds),
        },
      },
      `Ciclo 0${draftCampaign.cycleNumber} atualizado.`,
    );
    setEditingId(null);
    setDraftCampaign(null);
  }

  async function saveSettingsDraft(e: FormEvent) {
    e.preventDefault();
    if (!draftSettings) return;
    await patchDashboard(
      {
        type: "settings",
        patch: {
          unitCostBrl: Number(draftSettings.unitCostBrl),
          minMarginPct: Number(draftSettings.minMarginPct),
          maxDiscountPct: Number(draftSettings.maxDiscountPct),
          controlGroupPct: Number(draftSettings.controlGroupPct),
          sessionMaxOffers: Number(draftSettings.sessionMaxOffers),
          minCooldownSeconds: Number(draftSettings.minCooldownSeconds),
          enableMobileTriggers: Boolean(draftSettings.enableMobileTriggers),
        },
      },
      "Regras de margem e proteções salvas.",
    );
  }

  if (!authToken) {
    const isSetup = authMode === "setup_required";
    return (
      <div className="min-h-screen bg-[#faf8f6] px-4 py-12 text-[#3a1d18]">
        <div className="mx-auto max-w-md">
          <a
            href="/"
            className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#6b4c45] hover:text-[#3a1d18]"
          >
            <ArrowLeft className="size-4" /> Voltar para a loja Crocá
          </a>

          <div className="rounded-2xl border border-[#e7dcd2] bg-white p-7">
            <div className="mb-4 flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-[#fff1f3] text-[#d81f3a]">
                <Lock className="size-5" />
              </span>
              <div>
                <h1 className="text-lg font-bold tracking-tight">Crocá · Recuperação de Vendas</h1>
                <p className="text-xs text-[#6b4c45]">
                  {authMode === "loading"
                    ? "Verificando acesso..."
                    : isSetup
                      ? "Primeiro acesso — defina a senha do painel"
                      : "Área restrita ao administrador"}
                </p>
              </div>
            </div>

            {authMode !== "loading" && (
              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {isSetup && (
                  <p className="rounded-lg border border-[#f2dfd4] bg-[#fff8f1] p-3 text-xs leading-relaxed text-[#5c3d36]">
                    Crie a senha de administrador abaixo (armazenada com hash seguro no servidor) ou configure{" "}
                    <code className="font-mono font-semibold">RECOVERY_ADMIN_PASSCODE</code> em Settings → Secrets.
                  </p>
                )}

                <div>
                  <label htmlFor="adm-pass" className="mb-1.5 block text-xs font-semibold text-[#5c3d36]">
                    {isSetup ? "Nova senha de administrador (mín. 8 caracteres)" : "Senha de administrador"}
                  </label>
                  <input
                    id="adm-pass"
                    type="password"
                    required
                    minLength={isSetup ? 8 : 1}
                    autoComplete={isSetup ? "new-password" : "current-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-11 w-full rounded-lg border border-[#dccfc4] bg-white px-3 text-sm focus:border-[#d81f3a] focus:outline-none"
                    placeholder="••••••••"
                  />
                </div>

                {isSetup && (
                  <div>
                    <label htmlFor="adm-pass-2" className="mb-1.5 block text-xs font-semibold text-[#5c3d36]">
                      Confirmar senha
                    </label>
                    <input
                      id="adm-pass-2"
                      type="password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="h-11 w-full rounded-lg border border-[#dccfc4] bg-white px-3 text-sm focus:border-[#d81f3a] focus:outline-none"
                      placeholder="Repita a senha"
                    />
                  </div>
                )}

                {authError && (
                  <p role="alert" className="rounded-lg bg-[#fdecec] px-3 py-2 text-xs font-semibold text-[#a6192e]">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="h-11 w-full rounded-lg bg-[#d81f3a] text-sm font-bold text-white transition-colors hover:bg-[#b81830] disabled:opacity-60"
                >
                  {authSubmitting
                    ? "Validando..."
                    : isSetup
                      ? "Criar senha e abrir painel"
                      : "Entrar no painel"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  const summary = data?.summary;
  const chartData = (summary?.byCycle ?? []).map((c) => ({
    ciclo: `C0${c.cycleNumber}`,
    nome: c.name,
    impressoes: c.impressions,
    aceites: c.acceptances,
    receita: c.recoveredRevenueBrl,
  }));

  return (
    <div className="min-h-screen bg-[#faf8f6] text-[#3a1d18]">
      <header className="sticky top-0 z-20 border-b border-[#e7dcd2] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <img src="/croca/logo.svg" alt="Crocá" className="h-7 w-auto" />
            <div className="border-l border-[#e7dcd2] pl-3">
              <h1 className="text-sm font-bold leading-tight sm:text-base">Smart Exit &amp; Recovery</h1>
              <p className="text-xs text-[#6b4c45]">8 Ciclos · Desconto Servidor · Grupo de Controle</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#e7dcd2] bg-white px-3 text-xs font-semibold text-[#5c3d36] hover:bg-[#faf8f6]"
            >
              <ArrowLeft className="size-3.5" /> Loja
            </a>
            <button
              type="button"
              onClick={() => void fetchDashboard(authToken)}
              disabled={loadingData}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#e7dcd2] bg-white px-3 text-xs font-semibold text-[#5c3d36] hover:bg-[#faf8f6] disabled:opacity-50"
            >
              <RefreshCw className={`size-3.5 ${loadingData ? "animate-spin" : ""}`} /> Atualizar
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#e7dcd2] bg-white px-3 text-xs font-semibold text-[#a6192e] hover:bg-[#fff5f6]"
            >
              <LogOut className="size-3.5" /> Sair
            </button>
          </div>
        </div>

        <nav className="mx-auto flex max-w-7xl gap-1 px-4 sm:px-6" aria-label="Seções do painel">
          {[
            { key: "overview" as const, label: "Visão Geral & Métricas", icon: BarChart3 },
            { key: "campaigns" as const, label: "8 Campanhas de Saída", icon: Zap },
            { key: "settings" as const, label: "Margem & Proteções", icon: ShieldCheck },
          ].map(({ key, label, icon: Icon }) => {
            const active = tab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
                  active
                    ? "border-[#d81f3a] text-[#d81f3a]"
                    : "border-transparent text-[#6b4c45] hover:text-[#3a1d18]"
                }`}
              >
                <Icon className="size-4" />
                {label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {saveMessage && (
          <div className="flex items-center gap-2 rounded-xl border border-[#b9e4ce] bg-[#eefaf3] px-4 py-2.5 text-sm font-semibold text-[#16794c]">
            <CheckCircle2 className="size-4" /> {saveMessage}
          </div>
        )}
        {saveError && (
          <div className="rounded-xl border border-[#f5c2c7] bg-[#fdecec] px-4 py-2.5 text-sm font-semibold text-[#a6192e]">
            {saveError}
          </div>
        )}

        {!data && loadingData && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-28 animate-pulse rounded-xl border border-[#e7dcd2] bg-white p-5" />
            ))}
          </div>
        )}

        {data && summary && tab === "overview" && (
          <>
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Indicadores principais">
              <KpiCard
                label="Taxa de Aceitação"
                value={pctText(summary.acceptanceRatePct)}
                sub={`${summary.totalAcceptances} aceitas de ${summary.totalImpressions} exibidas`}
              />
              <KpiCard
                label="Conversão Recuperada"
                value={`${summary.paidOrders} pedidos`}
                sub={`${pctText(summary.recoveredConversionPct)} sobre impressões · ${brl(summary.recoveredRevenueBrl)}`}
              />
              <KpiCard
                label="Ticket Médio Recuperado"
                value={brl(summary.recoveredAovBrl)}
                sub={`Desconto médio: ${brl(summary.avgDiscountBrl)}`}
              />
              <KpiCard
                label="Lucro Incremental"
                value={brl(summary.incrementalProfitBrl)}
                sub={`Descontos concedidos: ${brl(summary.totalDiscountBrl)}`}
                accent={summary.incrementalProfitBrl >= 0 ? "positive" : "negative"}
              />
            </section>

            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Funil operacional">
              <MiniStat label="Saídas detectadas" value={String(summary.totalExitIntents)} />
              <MiniStat label="Checkouts iniciados (recuperação)" value={String(summary.checkoutsStarted)} />
              <MiniStat label="Abandono pós-checkout" value={pctText(summary.postCheckoutAbandonmentPct)} />
              <MiniStat label="Tokens ativos válidos" value={String(data.activeTokensCount)} />
            </section>

            <section className="grid gap-6 lg:grid-cols-3">
              <div className="rounded-xl border border-[#e7dcd2] bg-white p-5 lg:col-span-2">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold">Desempenho por Ciclo (C01 – C08)</h2>
                    <p className="text-xs text-[#6b4c45]">Receita recuperada (R$) e ofertas aceitas por campanha</p>
                  </div>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#efe6de" />
                      <XAxis dataKey="ciclo" tick={{ fontSize: 12, fill: "#6b4c45" }} />
                      <YAxis tick={{ fontSize: 12, fill: "#6b4c45" }} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: 10,
                          borderColor: "#e7dcd2",
                          fontSize: 12,
                        }}
                      />
                      <Bar dataKey="receita" name="Receita (R$)" fill="#d81f3a" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="aceites" name="Ofertas aceitas" fill="#3a1d18" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-xl border border-[#e7dcd2] bg-white p-5">
                <div className="mb-3 flex items-center gap-2">
                  <TrendingUp className="size-4 text-[#d81f3a]" />
                  <h2 className="text-sm font-bold">Grupo de Controle ({data.settings.controlGroupPct}%)</h2>
                </div>
                <p className="mb-4 text-xs leading-relaxed text-[#6b4c45]">
                  Compara visitantes expostos às campanhas contra o grupo de controle (sem pop-up) para medir compras
                  que aconteceriam mesmo sem desconto.
                </p>
                <dl className="space-y-2.5 text-xs">
                  <div className="flex justify-between border-b border-[#f3ebe4] pb-2">
                    <dt className="text-[#6b4c45]">Conversão (Expostos)</dt>
                    <dd className="font-bold tabular-nums">
                      {pctText(summary.controlComparison.treatmentConversionPct)} ({summary.controlComparison.treatmentPaidOrders}/
                      {summary.controlComparison.treatmentVisitors})
                    </dd>
                  </div>
                  <div className="flex justify-between border-b border-[#f3ebe4] pb-2">
                    <dt className="text-[#6b4c45]">Conversão (Controle)</dt>
                    <dd className="font-bold tabular-nums">
                      {pctText(summary.controlComparison.controlConversionPct)} ({summary.controlComparison.controlPaidOrders}/
                      {summary.controlComparison.controlVisitors})
                    </dd>
                  </div>
                  <div className="flex justify-between border-b border-[#f3ebe4] pb-2">
                    <dt className="text-[#6b4c45]">Ganho incremental (Lift)</dt>
                    <dd className="font-bold tabular-nums text-[#16794c]">
                      {summary.controlComparison.incrementalLiftPct >= 0 ? "+" : ""}
                      {pctText(summary.controlComparison.incrementalLiftPct)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#6b4c45]">Comprariam sem desconto (est.)</dt>
                    <dd className="font-bold tabular-nums">
                      {pctText(summary.controlComparison.estimatedBaselineOrdersPct)}
                    </dd>
                  </div>
                </dl>
              </div>
            </section>

            <section className="overflow-hidden rounded-xl border border-[#e7dcd2] bg-white">
              <div className="border-b border-[#e7dcd2] px-5 py-3.5">
                <h2 className="text-sm font-bold">Comparativo Detalhado dos 8 Ciclos</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#e7dcd2] bg-[#faf8f6] text-[11px] font-semibold uppercase tracking-wide text-[#6b4c45]">
                    <tr>
                      <th className="px-4 py-3">Ciclo</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-3 py-3 text-right">Desc.</th>
                      <th className="px-3 py-3 text-right">Exibidas</th>
                      <th className="px-3 py-3 text-right">Aceitas</th>
                      <th className="px-3 py-3 text-right">Taxa Aceite</th>
                      <th className="px-3 py-3 text-right">Checkouts</th>
                      <th className="px-3 py-3 text-right">Pagos</th>
                      <th className="px-3 py-3 text-right">Receita</th>
                      <th className="px-4 py-3 text-right">Lucro Incr.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f1e9e2] tabular-nums">
                    {summary.byCycle.map((row) => (
                      <tr key={row.campaignId} className="hover:bg-[#fdfaf7]">
                        <td className="px-4 py-3 font-semibold">
                          <span className="mr-1.5 text-[#a6192e]">0{row.cycleNumber}</span>
                          {row.name}
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`inline-block rounded px-2 py-0.5 text-[11px] font-semibold ${
                              row.enabled
                                ? "bg-[#eefaf3] text-[#16794c]"
                                : "bg-[#f3eeea] text-[#7c6159]"
                            }`}
                          >
                            {row.enabled ? "Ativo" : "Pausado"}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right font-semibold">{row.discountPct}%</td>
                        <td className="px-3 py-3 text-right">{row.impressions}</td>
                        <td className="px-3 py-3 text-right">{row.acceptances}</td>
                        <td className="px-3 py-3 text-right">{pctText(row.acceptanceRatePct)}</td>
                        <td className="px-3 py-3 text-right">{row.checkoutsStarted}</td>
                        <td className="px-3 py-3 text-right font-bold">{row.paidOrders}</td>
                        <td className="px-3 py-3 text-right font-semibold">{brl(row.recoveredRevenueBrl)}</td>
                        <td className="px-4 py-3 text-right font-semibold text-[#16794c]">
                          {brl(row.incrementalProfitBrl)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {data && tab === "campaigns" && (
          <section className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-3 lg:col-span-2">
              {data.campaigns.map((c) => {
                const metrics = data.summary.byCycle.find((m) => m.campaignId === c.id);
                const isEditing = editingId === c.id;
                return (
                  <div
                    key={c.id}
                    className={`rounded-xl border bg-white p-4 transition-colors ${
                      isEditing ? "border-[#d81f3a]" : "border-[#e7dcd2]"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-[#fff1f3] px-2 py-0.5 text-[11px] font-bold text-[#a6192e]">
                            CICLO 0{c.cycleNumber}
                          </span>
                          <h3 className="text-sm font-bold">{c.name}</h3>
                          <span className="text-xs font-bold tabular-nums text-[#d81f3a]">
                            {c.discountPct}% OFF
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#6b4c45]">
                          Gatilho: {TRIGGER_LABELS[c.trigger] || c.trigger} · Validade: {c.ttlMinutes} min · Limite:{" "}
                          {c.maxPerVisitorPerDay}x/dia
                        </p>
                        <p className="mt-1.5 text-xs italic text-[#4d2f29]">“{c.headline}”</p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void toggleCampaign(c)}
                          className={`h-8 rounded-lg px-3 text-xs font-semibold transition-colors ${
                            c.enabled
                              ? "bg-[#eefaf3] text-[#16794c] hover:bg-[#dff4e7]"
                              : "bg-[#f3eeea] text-[#6b4c45] hover:bg-[#e8dfd7]"
                          }`}
                        >
                          {c.enabled ? "Ativo" : "Pausado"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(c.id);
                            setDraftCampaign({ ...c });
                          }}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#dccfc4] px-3 text-xs font-semibold hover:bg-[#faf8f6]"
                        >
                          <SlidersHorizontal className="size-3.5" /> Editar
                        </button>
                      </div>
                    </div>

                    {metrics && (
                      <div className="mt-3 flex flex-wrap gap-4 border-t border-[#f3ebe4] pt-2.5 text-[11px] tabular-nums text-[#6b4c45]">
                        <span>Exibidas: <strong>{metrics.impressions}</strong></span>
                        <span>Aceitas: <strong>{metrics.acceptances}</strong> ({pctText(metrics.acceptanceRatePct)})</span>
                        <span>Pagos: <strong>{metrics.paidOrders}</strong></span>
                        <span>Receita: <strong>{brl(metrics.recoveredRevenueBrl)}</strong></span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="lg:sticky lg:top-28 lg:self-start">
              <div className="rounded-xl border border-[#e7dcd2] bg-white p-5">
                {draftCampaign ? (
                  <form onSubmit={saveCampaignDraft} className="space-y-3.5">
                    <div className="flex items-center justify-between border-b border-[#f1e9e2] pb-2.5">
                      <h2 className="text-sm font-bold">Editar Ciclo 0{draftCampaign.cycleNumber}</h2>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setDraftCampaign(null);
                        }}
                        className="text-xs font-semibold text-[#6b4c45] hover:text-[#3a1d18]"
                      >
                        Fechar
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <label className="block text-xs font-semibold">
                        Desconto (%)
                        <input
                          type="number"
                          step="0.5"
                          min={0}
                          max={data.settings.maxDiscountPct}
                          value={draftCampaign.discountPct}
                          onChange={(e) =>
                            setDraftCampaign({ ...draftCampaign, discountPct: Number(e.target.value) })
                          }
                          className="mt-1 h-9 w-full rounded-lg border border-[#dccfc4] px-2.5 text-sm tabular-nums"
                        />
                      </label>
                      <label className="block text-xs font-semibold">
                        Validade (min)
                        <input
                          type="number"
                          min={5}
                          max={1440}
                          value={draftCampaign.ttlMinutes}
                          onChange={(e) =>
                            setDraftCampaign({ ...draftCampaign, ttlMinutes: Number(e.target.value) })
                          }
                          className="mt-1 h-9 w-full rounded-lg border border-[#dccfc4] px-2.5 text-sm tabular-nums"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <label className="block text-xs font-semibold">
                        Limite / visitante / dia
                        <input
                          type="number"
                          min={1}
                          max={5}
                          value={draftCampaign.maxPerVisitorPerDay}
                          onChange={(e) =>
                            setDraftCampaign({ ...draftCampaign, maxPerVisitorPerDay: Number(e.target.value) })
                          }
                          className="mt-1 h-9 w-full rounded-lg border border-[#dccfc4] px-2.5 text-sm tabular-nums"
                        />
                      </label>
                      <label className="block text-xs font-semibold">
                        Atraso gatilho (seg)
                        <input
                          type="number"
                          min={0}
                          max={300}
                          value={draftCampaign.delaySeconds}
                          onChange={(e) =>
                            setDraftCampaign({ ...draftCampaign, delaySeconds: Number(e.target.value) })
                          }
                          className="mt-1 h-9 w-full rounded-lg border border-[#dccfc4] px-2.5 text-sm tabular-nums"
                        />
                      </label>
                    </div>

                    <label className="block text-xs font-semibold">
                      Título da oferta
                      <input
                        type="text"
                        required
                        maxLength={200}
                        value={draftCampaign.headline}
                        onChange={(e) => setDraftCampaign({ ...draftCampaign, headline: e.target.value })}
                        className="mt-1 h-9 w-full rounded-lg border border-[#dccfc4] px-2.5 text-sm"
                      />
                    </label>

                    <label className="block text-xs font-semibold">
                      Subtítulo
                      <input
                        type="text"
                        required
                        maxLength={200}
                        value={draftCampaign.subheadline}
                        onChange={(e) => setDraftCampaign({ ...draftCampaign, subheadline: e.target.value })}
                        className="mt-1 h-9 w-full rounded-lg border border-[#dccfc4] px-2.5 text-sm"
                      />
                    </label>

                    <label className="block text-xs font-semibold">
                      Descrição
                      <textarea
                        rows={3}
                        required
                        maxLength={320}
                        value={draftCampaign.body}
                        onChange={(e) => setDraftCampaign({ ...draftCampaign, body: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-[#dccfc4] p-2.5 text-sm"
                      />
                    </label>

                    <label className="block text-xs font-semibold">
                      Texto do botão (CTA)
                      <input
                        type="text"
                        required
                        maxLength={60}
                        value={draftCampaign.ctaLabel}
                        onChange={(e) => setDraftCampaign({ ...draftCampaign, ctaLabel: e.target.value })}
                        className="mt-1 h-9 w-full rounded-lg border border-[#dccfc4] px-2.5 text-sm"
                      />
                    </label>

                    <p className="text-[11px] text-[#6b4c45]">
                      Teto seguro calculado pela margem atual: <strong>{data.maxSafeDiscountPct}% OFF</strong>.
                    </p>

                    <button
                      type="submit"
                      className="h-10 w-full rounded-lg bg-[#d81f3a] text-sm font-bold text-white hover:bg-[#b81830]"
                    >
                      Salvar campanha
                    </button>
                  </form>
                ) : (
                  <div className="py-6 text-center text-xs text-[#6b4c45]">
                    Selecione <strong>Editar</strong> em qualquer um dos 8 ciclos para alterar mensagem, CTA, percentual
                    de desconto, validade ou frequência.
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {data && draftSettings && tab === "settings" && (
          <section className="max-w-2xl rounded-xl border border-[#e7dcd2] bg-white p-6">
            <h2 className="text-base font-bold">Limites de Margem, Frequência e Grupo de Controle</h2>
            <p className="mt-1 text-xs text-[#6b4c45]">
              Toda oferta emitida pelo servidor passa por estas proteções antes de gerar o token promocional.
            </p>

            <div className="mt-4 rounded-lg border border-[#f2dfd4] bg-[#fff8f1] p-3.5 text-xs">
              Desconto máximo permitido agora sem romper a margem mínima:{" "}
              <strong className="tabular-nums text-[#a6192e]">{data.maxSafeDiscountPct}% OFF</strong> por pacote de
              250 g (R$ 35,89).
            </div>

            <form onSubmit={saveSettingsDraft} className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold">
                Custo unitário por pacote 250 g (R$)
                <input
                  type="number"
                  step="0.1"
                  min={1}
                  max={200}
                  value={draftSettings.unitCostBrl}
                  onChange={(e) => setDraftSettings({ ...draftSettings, unitCostBrl: Number(e.target.value) })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#dccfc4] px-3 text-sm tabular-nums"
                />
              </label>

              <label className="block text-xs font-semibold">
                Margem bruta mínima (%)
                <input
                  type="number"
                  step="1"
                  min={5}
                  max={85}
                  value={draftSettings.minMarginPct}
                  onChange={(e) => setDraftSettings({ ...draftSettings, minMarginPct: Number(e.target.value) })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#dccfc4] px-3 text-sm tabular-nums"
                />
              </label>

              <label className="block text-xs font-semibold">
                Teto máximo de desconto (%)
                <input
                  type="number"
                  step="1"
                  min={1}
                  max={50}
                  value={draftSettings.maxDiscountPct}
                  onChange={(e) => setDraftSettings({ ...draftSettings, maxDiscountPct: Number(e.target.value) })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#dccfc4] px-3 text-sm tabular-nums"
                />
              </label>

              <label className="block text-xs font-semibold">
                Grupo de controle sem pop-up (%)
                <input
                  type="number"
                  step="1"
                  min={0}
                  max={50}
                  value={draftSettings.controlGroupPct}
                  onChange={(e) => setDraftSettings({ ...draftSettings, controlGroupPct: Number(e.target.value) })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#dccfc4] px-3 text-sm tabular-nums"
                />
              </label>

              <label className="block text-xs font-semibold">
                Máx. ofertas por sessão
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={draftSettings.sessionMaxOffers}
                  onChange={(e) => setDraftSettings({ ...draftSettings, sessionMaxOffers: Number(e.target.value) })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#dccfc4] px-3 text-sm tabular-nums"
                />
              </label>

              <label className="block text-xs font-semibold">
                Intervalo mínimo entre ofertas (seg)
                <input
                  type="number"
                  min={10}
                  max={600}
                  value={draftSettings.minCooldownSeconds}
                  onChange={(e) => setDraftSettings({ ...draftSettings, minCooldownSeconds: Number(e.target.value) })}
                  className="mt-1 h-10 w-full rounded-lg border border-[#dccfc4] px-3 text-sm tabular-nums"
                />
              </label>

              <label className="flex items-center gap-2.5 text-xs font-semibold sm:col-span-2">
                <input
                  type="checkbox"
                  checked={draftSettings.enableMobileTriggers}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, enableMobileTriggers: e.target.checked })
                  }
                  className="size-4 accent-[#d81f3a]"
                />
                Ativar gatilhos seguros no mobile (sem bloquear gestos ou botão voltar)
              </label>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="h-10 rounded-lg bg-[#d81f3a] px-6 text-sm font-bold text-white hover:bg-[#b81830]"
                >
                  Salvar configurações
                </button>
              </div>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}

function KpiCard(props: { label: string; value: string; sub: string; accent?: "positive" | "negative" }) {
  const valueTone =
    props.accent === "positive"
      ? "text-[#16794c]"
      : props.accent === "negative"
        ? "text-[#a6192e]"
        : "text-[#3a1d18]";
  return (
    <div className="rounded-xl border border-[#e7dcd2] bg-white p-5">
      <p className="text-xs font-semibold text-[#6b4c45]">{props.label}</p>
      <p className={`mt-1.5 text-2xl font-extrabold tabular-nums tracking-tight ${valueTone}`}>{props.value}</p>
      <p className="mt-1 text-xs text-[#7c6159]">{props.sub}</p>
    </div>
  );
}

function MiniStat(props: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-[#e7dcd2] bg-white px-4 py-3">
      <span className="text-xs font-medium text-[#6b4c45]">{props.label}</span>
      <span className="text-sm font-bold tabular-nums">{props.value}</span>
    </div>
  );
}
