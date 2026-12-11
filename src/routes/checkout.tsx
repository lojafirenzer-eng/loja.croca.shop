import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, CreditCard, Loader2, Lock, ShoppingBag, Truck, Zap } from "@/components/checkout/icons";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";

import { MobileSummary, OrderSummary, type ValidatedRecoveryDisplay } from "@/components/checkout/OrderSummary";
import { CheckoutFooter, CheckoutHeader, Field, PixIcon, StepCard, type StepState } from "@/components/checkout/parts";
import { PaidScreen, ThreeDSScreen, type ThreeDS } from "@/components/checkout/CardScreens";
import { PixScreen } from "@/components/checkout/PixScreen";
import { threeDsParams } from "@/lib/vizzionpay";
import { identifyTikTokBrowser, tikTokClickId, trackCardPaid, trackPixGenerated, trackTikTokBrowser } from "@/lib/tiktok-tracking";
import { Button } from "@/components/ui/button";
import { BUMP, DISPATCH_ORIGIN, MAX_INSTALLMENTS, SHIPPING_METHODS, findShippingMethod, formatBRL, getRecoveryVisitorId, isValidCep, loadCart, markPurchaseCompletedLocally, readTracking, saveCart, setQty, summarize, thumb, type CartState, type PaymentMethod, type ShippingMethodId } from "@/lib/cart";
import { CARD_MASKS, MASKS, cardBrand, cardForGateway, emptyCard, emptyForm, validateAddress, validateCard, validateIdentity, type CardErrors, type CardForm, type CheckoutForm, type FieldErrors } from "@/lib/checkout-form";

// Card charging switch: while CARD_LIVE is false the card option stays visible but only asks the buyer to use Pix,
// and card data never leaves the browser.
const CARD_LIVE = true;
const CARD_PAUSED_MSG = "O pagamento com cartão está indisponível no momento. Escolha Pix para finalizar seu pedido, com aprovação imediata.";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Finalizar compra | Crocá" },
      { name: "description", content: "Finalize sua compra do Crocá com Pix ou cartão de crédito, rápido e seguro." },
      { property: "og:title", content: "Finalizar compra | Crocá" },
      { property: "og:description", content: "Finalize sua compra do Crocá com Pix ou cartão de crédito, rápido e seguro." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
    // Start downloading the fonts and logo with the page instead of after the styles load.
    links: [
      ...["Regular", "SemiBold", "Bold", "ExtraBold"].map((w) => ({ rel: "preload", href: `/fonts/Gilroy-${w}.woff2`, as: "font", type: "font/woff2", crossOrigin: "anonymous" as const })),
      { rel: "preload", href: "/croca/logo.svg", as: "image" },
    ],
  }),
  component: CheckoutPage,
});

const FORM_KEY = "ps-checkout-form-v1";
const SHIPPING_KEY = "ps-checkout-shipping-v1";
type Step = 1 | 2 | 3;

function CheckoutPage() {
  const [cart, setCart] = useState<CartState | null>(null);
  const [form, setForm] = useState<CheckoutForm>(emptyForm);
  const [shippingMethod, setShippingMethod] = useState<ShippingMethodId>("correios-gratis");
  const [step, setStep] = useState<Step>(1);
  const [completed, setCompleted] = useState<0 | 1 | 2>(0);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [payError, setPayError] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("pix");
  const [installments, setInstallments] = useState(MAX_INSTALLMENTS);
  // Card data stays in memory only (never saved to the browser storage or sent to our server).
  const [card, setCard] = useState<CardForm>(emptyCard);
  const [cardErrors, setCardErrors] = useState<CardErrors>({});
  const [threeDS, setThreeDS] = useState<(ThreeDS & { code: string; amount: number }) | null>(null);
  const [done, setDone] = useState<{ code: string; amount: number; email: string; transaction: string | null } | null>(null);
  const [validatedRecovery, setValidatedRecovery] = useState<(ValidatedRecoveryDisplay & { token: string; tokenId: string; campaignId: string }) | null>(null);
  const lastCep = useRef("");
  const recoveryStartedFired = useRef(false);

  useEffect(() => {
    const c = loadCart();
    setCart(c);
    try {
      const saved = JSON.parse(sessionStorage.getItem(FORM_KEY) || "{}");
      const initialZip = saved.zipcode || (c.cep ? (MASKS.zipcode?.(c.cep) ?? c.cep) : "");
      setForm({ ...emptyForm, ...saved, zipcode: initialZip });
      const savedShip = sessionStorage.getItem(SHIPPING_KEY);
      if (savedShip && findShippingMethod(savedShip)) {
        setShippingMethod(savedShip as ShippingMethodId);
      }
      if (initialZip && isValidCep(initialZip) && !saved.city) {
        const cleanCep = initialZip.replace(/\D/g, "");
        lastCep.current = cleanCep;
        void fetch(`https://viacep.com.br/ws/${cleanCep}/json/`)
          .then((r) => r.json())
          .then((a) => {
            if (!a || a.erro) return;
            setForm((f) => ({
              ...f,
              street: f.street || a.logradouro || "",
              district: f.district || a.bairro || "",
              city: f.city || a.localidade || "",
              state: f.state || a.uf || "",
            }));
          })
          .catch(() => {});
      }
    } catch {
      /* ignore */
    }
    readTracking();
  }, []);

  useEffect(() => {
    if (cart) saveCart(cart);
  }, [cart]);

  // Server-side validation of recovery promo token whenever cart items or token change.
  const recoveryTokenKey = cart?.recovery?.token ?? "";
  const itemsSignature = (cart?.items ?? []).map((i) => `${i.id}:${i.qty}`).join(",");
  useEffect(() => {
    if (!cart || !recoveryTokenKey || cart.items.length === 0) {
      setValidatedRecovery(null);
      return;
    }
    let cancelled = false;
    void fetch("/api/public/recovery/validate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        token: recoveryTokenKey,
        method: "pix",
        items: cart.items,
      }),
    })
      .then((r) => r.json())
      .then((res) => {
        if (cancelled) return;
        if (res && res.valid === true) {
          setValidatedRecovery({
            token: recoveryTokenKey,
            tokenId: String(res.tokenId || ""),
            code: String(res.code || ""),
            campaignId: String(res.campaignId || ""),
            campaignName: String(res.campaignName || "Oferta especial"),
            discountPct: Number(res.discountPct || 0),
            discountBrl: Number(res.discountBrl || 0),
          });
        } else {
          setValidatedRecovery(null);
          setCart((prev) => (prev && prev.recovery ? { ...prev, recovery: null } : prev));
        }
      })
      .catch(() => {
        if (!cancelled) setValidatedRecovery(null);
      });
    return () => {
      cancelled = true;
    };
  }, [recoveryTokenKey, itemsSignature]);

  // Recovery analytics: fire checkout_started once per checkout session (for treatment & control attribution).
  useEffect(() => {
    if (!cart || recoveryStartedFired.current || !cart.items.some((i) => i.id !== BUMP.id)) return;
    recoveryStartedFired.current = true;
    const baseSummary = summarize(cart.items, { coupon: cart.coupon, cep: cart.cep, method: "pix", shippingMethod });
    const visitorId = getRecoveryVisitorId();
    const sessionId =
      (() => {
        try {
          let sid = sessionStorage.getItem("croca-recovery-sid-v1");
          if (!sid) {
            sid = `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
            sessionStorage.setItem("croca-recovery-sid-v1", sid);
          }
          return sid;
        } catch {
          return `s_${Date.now().toString(36)}`;
        }
      })();
    void fetch("/api/public/recovery/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        event: "checkout_started",
        visitorId,
        sessionId,
        campaignId: cart.recovery?.campaignId ?? null,
        tokenId: cart.recovery?.tokenId ?? null,
        cartValueBrl: baseSummary.subtotal,
        itemCount: baseSummary.count,
        device: window.innerWidth < 768 ? "mobile" : "desktop",
        path: "/checkout",
      }),
    }).catch(() => {});
  }, [cart, shippingMethod]);

  // TikTok Pixel + Events API: InitiateCheckout once per checkout page load (deduplicated via shared event_id).
  const tikTokFired = useRef(false);
  const addPaymentInfoFired = useRef(false);
  useEffect(() => {
    if (!cart || tikTokFired.current || !cart.items.some((i) => i.id !== BUMP.id)) return;
    tikTokFired.current = true;
    const eventId = crypto.randomUUID();
    const s = summarize(cart.items, { coupon: cart.coupon, cep: cart.cep, method: "pix", shippingMethod });
    const properties = {
      currency: "BRL" as const,
      value: s.total,
      contents: s.lines.map((l) => ({
        content_id: l.id,
        content_type: "product" as const,
        content_name: `Crocá (${l.kit.title} · ${l.kit.dose})`,
        price: l.kit.price,
        quantity: l.qty,
      })),
    };
    trackTikTokBrowser("InitiateCheckout", eventId, properties);
    void fetch("/api/public/tiktok-checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        event: "InitiateCheckout",
        eventId,
        method: "pix",
        shippingMethod,
        items: cart.items,
        coupon: cart.coupon,
        cep: cart.cep,
        ttclid: tikTokClickId(),
      }),
    }).catch(() => { /* tracking must never interrupt checkout */ });
  }, [cart, shippingMethod]);

  const xFired = useRef(false);
  useEffect(() => {
    if (!cart || xFired.current) return;
    const twq = (window as unknown as { twq?: (...a: unknown[]) => void }).twq;
    if (typeof twq !== "function") return;
    xFired.current = true;
    const s = summarize(cart.items, { coupon: cart.coupon, cep: cart.cep });
    twq("event", "tw-rj2co-rjegc", {
      value: s.total > 0 ? s.total : null,
      currency: "BRL",
      contents: s.lines.map((l) => ({ content_id: l.id, num_items: l.qty })),
    });
  }, [cart]);

  useEffect(() => {
    try {
      sessionStorage.setItem(FORM_KEY, JSON.stringify(form));
    } catch {
      /* ignore */
    }
  }, [form]);

  useEffect(() => {
    try {
      sessionStorage.setItem(SHIPPING_KEY, shippingMethod);
    } catch {
      /* ignore */
    }
  }, [shippingMethod]);

  // Until the saved cart is read (right after the page appears), the form is shown with a placeholder summary.
  const loading = cart === null;

  const finishCard = useCallback(
    (code: string, amount: number, transaction: string | null) => {
      const cardLines = summarize(cart?.items ?? [], { coupon: null, cep: form.zipcode, method: "card", shippingMethod }).lines;
      void identifyTikTokBrowser({ email: form.email, phone: form.phone, externalId: form.document });
      trackCardPaid(
        { transaction, code, amount },
        {
          currency: "BRL",
          value: amount,
          contents: cardLines.map((l) => ({
            content_id: l.id,
            content_type: "product" as const,
            content_name: `Crocá (${l.kit.title} · ${l.kit.dose})`,
            price: l.kit.price,
            quantity: l.qty,
          })),
        },
      );
      markPurchaseCompletedLocally(code);
      setThreeDS(null);
      setCard(emptyCard);
      setValidatedRecovery(null);
      setCart({ items: [], coupon: null, cep: "", pix: null, recovery: null });
      setDone({ code, amount, email: form.email.trim(), transaction });
      window.scrollTo({ top: 0 });
    },
    [cart?.items, form.document, form.email, form.phone, form.zipcode, shippingMethod],
  );
  const onThreeDSResult = useCallback(
    (status: "PAID" | "FAILED") => {
      if (!threeDS) return;
      if (status === "PAID") return finishCard(threeDS.code, threeDS.amount, threeDS.transaction);
      setThreeDS(null);
      setPayError("O banco não confirmou o pagamento. Tente novamente, use outro cartão ou pague com Pix.");
    },
    [threeDS, finishCard],
  );

  if (done) {
    return (
      <Shell>
        <PaidScreen code={done.code} amount={done.amount} email={done.email} transaction={done.transaction} onDone={() => (window.location.href = "/")} />
      </Shell>
    );
  }

  if (threeDS) {
    return (
      <Shell>
        <ThreeDSScreen data={threeDS} onResult={onThreeDSResult} />
      </Shell>
    );
  }

  if (cart && cart.pix && cart.items.length === 0) {
    return (
      <Shell>
        <PixScreen
          pix={cart.pix}
          onDone={() => {
            saveCart({ ...cart, pix: null });
            window.location.href = "/";
          }}
        />
      </Shell>
    );
  }

  if (cart && !cart.items.some((i) => i.id !== BUMP.id)) {
    return (
      <Shell>
        <div className="co-card mx-auto max-w-md p-8 text-center">
          <ShoppingBag className="mx-auto size-10 text-primary" aria-hidden="true" />
          <h1 className="mt-3 text-2xl font-extrabold text-primary">Seu carrinho está vazio</h1>
          <p className="mt-1 text-muted-foreground">Escolha seu sabor Crocá para continuar.</p>
          <Button asChild variant="checkout" size="xl" className="mt-6">
            <a href="/">Ver produtos</a>
          </Button>
        </div>
      </Shell>
    );
  }

  const selectedShipping = findShippingMethod(shippingMethod) ?? SHIPPING_METHODS[0];
  if (!selectedShipping) return null;
  const activeCep = isValidCep(form.zipcode) ? form.zipcode.replace(/\D/g, "") : cart?.cep ?? "";
  const rawPixSummary = summarize(cart?.items ?? [], {
    coupon: validatedRecovery ? null : (cart?.coupon ?? null),
    cep: activeCep,
    method: "pix",
    shippingMethod,
  });
  const pixSummary = validatedRecovery
    ? (() => {
        const discount = Math.min(rawPixSummary.subtotal, Math.round(validatedRecovery.discountBrl * 100) / 100);
        const total = Math.round(Math.max(0, rawPixSummary.subtotal - discount + (rawPixSummary.shipping || 0)) * 100) / 100;
        return {
          ...rawPixSummary,
          discount,
          total,
          installment: Math.round((total / MAX_INSTALLMENTS) * 100) / 100,
        };
      })()
    : rawPixSummary;
  const cardSummary = summarize(cart?.items ?? [], { coupon: null, cep: activeCep, method: "card", shippingMethod });
  const summary = method === "card" ? cardSummary : pixSummary;

  const hasBump = !!cart?.items.some((i) => i.id === BUMP.id);
  const toggleBump = () =>
    setCart((c) => (c ? { ...c, items: hasBump ? c.items.filter((i) => i.id !== BUMP.id) : [...c.items, { id: BUMP.id, qty: 1 }] } : c));

  const update = (name: keyof CheckoutForm, raw: string) => {
    const value = MASKS[name]?.(raw) ?? raw;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }));
    if (name === "zipcode") onCep(value);
  };

  async function onCep(value: string) {
    const cep = value.replace(/\D/g, "");
    setCart((c) => (c ? { ...c, cep: isValidCep(cep) ? cep : "" } : c));
    if (!isValidCep(cep) || cep === lastCep.current) return;
    lastCep.current = cep;
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const a = await res.json();
      if (a.erro) {
        setErrors((e) => ({ ...e, zipcode: "CEP não encontrado. Confira os números." }));
        return;
      }
      setForm((f) => ({
        ...f,
        street: f.street || a.logradouro || "",
        district: f.district || a.bairro || "",
        city: f.city || a.localidade || "",
        state: f.state || a.uf || "",
      }));
      setTimeout(() => document.getElementById(a.logradouro ? "co-number" : "co-street")?.focus(), 0);
    } catch {
      /* address lookup is only a convenience */
    }
  }

  const stateOf = (n: Step): StepState => (n === step ? "open" : n <= completed ? "done" : "locked");
  const go = (n: Step) => {
    setPayError("");
    setStep(n);
  };

  const fireAddPaymentInfo = (activeMethod: PaymentMethod = method) => {
    if (!cart || addPaymentInfoFired.current) return;
    addPaymentInfoFired.current = true;
    const eventId = crypto.randomUUID();
    const s = activeMethod === "card" ? cardSummary : pixSummary;
    const properties = {
      currency: "BRL" as const,
      value: s.total,
      contents: s.lines.map((l) => ({
        content_id: l.id,
        content_type: "product" as const,
        content_name: `Crocá (${l.kit.title} · ${l.kit.dose})`,
        price: l.kit.price,
        quantity: l.qty,
      })),
    };
    void identifyTikTokBrowser({ email: form.email, phone: form.phone, externalId: form.document });
    trackTikTokBrowser("AddPaymentInfo", eventId, properties);
    void fetch("/api/public/tiktok-checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        event: "AddPaymentInfo",
        eventId,
        method: activeMethod,
        shippingMethod,
        items: cart.items,
        coupon: activeMethod === "card" ? null : cart.coupon,
        cep: activeCep,
        ttclid: tikTokClickId(),
        customer: { email: form.email.trim(), phone: form.phone, document: form.document },
      }),
    }).catch(() => { /* tracking must never interrupt checkout */ });
  };

  const submitIdentity = (e: FormEvent) => {
    e.preventDefault();
    const errs = validateIdentity(form);
    setErrors(errs);
    if (Object.keys(errs).length) return focusFirst(errs);
    void identifyTikTokBrowser({ email: form.email, phone: form.phone, externalId: form.document });
    setCompleted((c) => (c < 1 ? 1 : c));
    if (completed >= 2) fireAddPaymentInfo(method);
    go(completed >= 2 ? 3 : 2);
  };

  const submitAddress = (e: FormEvent) => {
    e.preventDefault();
    const errs = validateAddress(form);
    setErrors(errs);
    if (Object.keys(errs).length) return focusFirst(errs);
    setCompleted(2);
    fireAddPaymentInfo(method);
    go(3);
  };

  async function pay() {
    if (submitting || !cart) return;
    const idErrs = validateIdentity(form);
    const addrErrs = validateAddress(form);
    if (Object.keys(idErrs).length || Object.keys(addrErrs).length) {
      setErrors({ ...idErrs, ...addrErrs });
      go(Object.keys(idErrs).length ? 1 : 2);
      return;
    }
    if (method === "card") {
      const errs = validateCard(card);
      setCardErrors(errs);
      const first = Object.keys(errs)[0];
      if (first) {
        setTimeout(() => document.getElementById(`co-card-${first}`)?.focus(), 0);
        return;
      }
      if (!CARD_LIVE) {
        setPayError(CARD_PAUSED_MSG);
        return;
      }
    }
    setSubmitting(true);
    setPayError("");
    try {
      const res = await fetch("/api/public/payment", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          method,
          shippingMethod,
          installments: method === "card" ? installments : 1,
          items: cart.items,
          coupon: method === "card" || validatedRecovery ? null : cart.coupon,
          recovery: {
            ...(method === "pix" && validatedRecovery ? { token: validatedRecovery.token } : {}),
            visitorId: getRecoveryVisitorId(),
          },
          customer: { name: form.name.trim(), email: form.email.trim(), document: form.document, phone: form.phone },
          address: {
            zipcode: form.zipcode,
            street: form.street.trim(),
            number: form.number.trim(),
            complement: form.complement.trim(),
            district: form.district.trim(),
            city: form.city.trim(),
            state: form.state.trim(),
          },
          tracking: { ...readTracking(), ttclid: tikTokClickId() },
          ...(method === "card"
            ? {
                card: cardForGateway(card),
                device: {
                  http_browser_language: navigator.language,
                  http_browser_color_depth: screen.colorDepth,
                  http_browser_screen_height: screen.height,
                  http_browser_screen_width: screen.width,
                  http_browser_time_difference: -new Date().getTimezoneOffset(),
                  http_browser_java_enabled: false,
                  http_browser_javascript_enabled: true,
                },
              }
            : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (method === "card") {
        if (!res.ok) throw new Error(data.error || "Não foi possível processar o cartão agora. Tente novamente.");
        if (data.status === "PAID") return finishCard(data.code, data.amount, data.transaction ?? null);
        if (data.status === "PENDING_3DS" || data.status === "PENDING") {
          const publicKey = typeof data.threeDS?.publicKey === "string" ? data.threeDS.publicKey : undefined;
          const auth = publicKey
            ? threeDsParams(
                cardForGateway(card),
                { zipcode: form.zipcode, street: form.street.trim(), number: form.number.trim(), complement: form.complement.trim(), district: form.district.trim(), city: form.city.trim(), state: form.state.trim() },
                { name: form.name.trim(), email: form.email.trim(), document: form.document, phone: form.phone },
              )
            : undefined;
          setThreeDS({ transaction: data.transaction, publicKey, auth, code: data.code, amount: data.amount });
          window.scrollTo({ top: 0 });
          return;
        }
        throw new Error("Não foi possível processar o cartão agora. Tente novamente.");
      }
      if (!res.ok || !data.pix) throw new Error(data.error || "Não foi possível concluir o pagamento agora. Tente novamente.");
      const pixContents = pixSummary.lines.map((l) => ({
        content_id: l.id,
        content_type: "product" as const,
        content_name: `Crocá (${l.kit.title} · ${l.kit.dose})`,
        price: l.kit.price,
        quantity: l.qty,
      }));
      void identifyTikTokBrowser({ email: form.email, phone: form.phone, externalId: form.document });
      trackPixGenerated(data, { currency: "BRL", value: data.amount, contents: pixContents });
      markPurchaseCompletedLocally(data.code);
      setValidatedRecovery(null);
      setCart({ items: [], coupon: null, cep: "", pix: { ...data, email: form.email.trim(), contents: pixContents, createdAt: Date.now() }, recovery: null });
      window.scrollTo({ top: 0 });
    } catch (err) {
      setPayError(err instanceof Error ? err.message : "Não foi possível concluir o pagamento agora. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  }

  const summaryProps = {
    summary,
    loading,
    coupon: validatedRecovery ? null : (cart?.coupon ?? null),
    recoveryOffer: validatedRecovery,
    paymentMethod: method,
    shippingOption: isValidCep(activeCep) ? selectedShipping : null,
    onQty: (id: string, qty: number) => setCart((c) => (c ? { ...c, items: setQty(c.items, id, qty) } : c)),
    onCoupon: (code: string | null) => {
      if (code) setValidatedRecovery(null);
      setCart((c) => (c ? { ...c, coupon: code ?? "", recovery: code ? null : c.recovery ?? null } : c));
    },
    onRemoveRecovery: () => {
      setValidatedRecovery(null);
      setCart((c) => (c ? { ...c, recovery: null } : c));
    },
  };

  const updateCard = (name: keyof CardForm, raw: string) => {
    setCard((c) => ({ ...c, [name]: CARD_MASKS[name]?.(raw) ?? raw }));
    if (cardErrors[name]) setCardErrors((e) => ({ ...e, [name]: undefined }));
  };
  const cardField = (name: keyof CardForm, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Field {...extra} name={`card-${name}`} label={label} value={card[name]} error={cardErrors[name]} onChange={(e) => updateCard(name, e.target.value)} />
  );
  const brand = cardBrand(card.number);

  const field = (name: keyof CheckoutForm, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Field {...extra} name={name} label={label} value={form[name]} error={errors[name]} onChange={(e) => update(name, e.target.value)} />
  );

  return (
    <Shell>
      <div className="mb-3.5 flex items-center justify-between sm:mb-5">
        <a href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary sm:text-sm">
          <ArrowLeft className="size-4" aria-hidden="true" /> Continuar comprando
        </a>
      </div>

      <div className="grid items-start gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8">
        <div className="space-y-3.5 sm:space-y-4">
          <StepCard
            number={1}
            title="Identificação"
            hint="Usaremos seu e-mail e celular para enviar a confirmação do pedido."
            state={stateOf(1)}
            onEdit={() => go(1)}
            summary={
              <>
                <p className="font-semibold">{form.name}</p>
                <p className="text-muted-foreground">{form.email} · {form.phone}</p>
              </>
            }
          >
            {/* Buttons stay disabled until the page is interactive, so an early tap can't put the customer's data in the address bar. */}
            <form onSubmit={submitIdentity} noValidate className="grid gap-3.5 sm:grid-cols-2 sm:gap-4">
              {field("name", "Nome completo", { autoComplete: "name", className: "sm:col-span-2", placeholder: "Seu nome e sobrenome" })}
              {field("email", "E-mail", { type: "email", autoComplete: "email", className: "sm:col-span-2", placeholder: "seu@email.com" })}
              {field("document", "CPF", { inputMode: "numeric", placeholder: "000.000.000-00" })}
              {field("phone", "Celular / WhatsApp", { type: "tel", autoComplete: "tel-national", placeholder: "(11) 99999-9999" })}
              <Button type="submit" variant="checkout" size="xl" className="sm:col-span-2" disabled={loading}>
                Continuar
              </Button>
            </form>
          </StepCard>

          <StepCard
            number={2}
            title="Entrega"
            hint="Informe o CEP para preencher o endereço automaticamente."
            state={stateOf(2)}
            onEdit={() => go(2)}
            summary={
              <>
                <p className="font-semibold">
                  {form.street}, {form.number}
                  {form.complement ? ` – ${form.complement}` : ""}
                </p>
                <p className="text-muted-foreground">
                  {form.district}, {form.city} - {form.state} · CEP {form.zipcode}
                </p>
                <p className="mt-1 text-xs font-semibold text-primary">
                  {selectedShipping.name} ({selectedShipping.eta}) · {selectedShipping.price === 0 ? "Grátis" : formatBRL(selectedShipping.price)} · Despacho de {DISPATCH_ORIGIN}
                </p>
              </>
            }
          >
            <form onSubmit={submitAddress} noValidate className="grid grid-cols-6 gap-3 sm:gap-4">
              {field("zipcode", "CEP", { inputMode: "numeric", autoComplete: "postal-code", placeholder: "00000-000", className: "col-span-6 sm:col-span-3" })}
              <div className="col-span-6 -mt-1.5 flex items-center sm:col-span-3 sm:mt-0 sm:items-end sm:pb-3">
                <a href="https://buscacepinter.correios.com.br/app/endereco/index.php" target="_blank" rel="noreferrer" className="text-xs font-semibold text-primary hover:underline sm:text-sm">
                  Não sei meu CEP
                </a>
              </div>
              {field("street", "Rua / Avenida", { autoComplete: "address-line1", className: "col-span-6 sm:col-span-4" })}
              {field("number", "Número", { inputMode: "numeric", className: "col-span-3 sm:col-span-2" })}
              {field("complement", "Complemento", { autoComplete: "address-line2", className: "col-span-3 sm:col-span-6", placeholder: "Opcional: apto, bloco" })}
              {field("district", "Bairro", { className: "col-span-6 sm:col-span-2" })}
              {field("city", "Cidade", { autoComplete: "address-level2", className: "col-span-4 sm:col-span-3" })}
              {field("state", "UF", { autoComplete: "address-level1", placeholder: "SP", className: "col-span-2 sm:col-span-1" })}

              {isValidCep(form.zipcode) && (
                <div className="col-span-6 space-y-3">
                  <div className="rounded-xl border border-primary/25 bg-primary-soft/60 px-3 py-2.5 text-xs sm:px-3.5">
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 font-bold text-primary sm:gap-x-2">
                      <Truck className="size-4 shrink-0" aria-hidden="true" />
                      <span>Despacho direto de {DISPATCH_ORIGIN}</span>
                      <span aria-hidden="true">→</span>
                      <span className="text-foreground">
                        {form.city && form.state ? `${form.city} - ${form.state.toUpperCase()}` : `CEP ${form.zipcode}`}
                      </span>
                    </div>
                    <p className="mt-1 text-muted-foreground">
                      Fretes calculados para o seu endereço com saída de São Paulo (SP) e código de rastreio oficial.
                    </p>
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-semibold sm:text-sm">Escolha a forma de envio</p>
                    <div role="radiogroup" aria-label="Forma de entrega" className="space-y-2.5">
                      {SHIPPING_METHODS.map((opt) => {
                        const selected = shippingMethod === opt.id;
                        return (
                          <Button
                            variant="ghost"
                            key={opt.id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => setShippingMethod(opt.id)}
                            className={`flex h-auto w-full items-center gap-2.5 whitespace-normal rounded-xl border-2 px-3 py-2.5 text-left transition-colors sm:gap-3 sm:px-3.5 sm:py-3 ${
                              selected ? "border-primary bg-primary-soft" : "border-border bg-card hover:border-primary/50"
                            }`}
                          >
                            <span
                              className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${
                                selected ? "border-primary" : "border-muted-foreground/40"
                              }`}
                              aria-hidden="true"
                            >
                              {selected && <span className="size-2.5 rounded-full bg-primary" />}
                            </span>
                            <span className="flex h-8 w-16 shrink-0 items-center justify-center rounded-lg border border-border bg-white px-1.5 py-1 sm:h-10 sm:w-24 sm:px-2">
                              <img
                                src={opt.logo}
                                alt={opt.carrier}
                                width="96"
                                height="28"
                                className="max-h-full max-w-full object-contain"
                              />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex flex-wrap items-center gap-1.5 text-sm font-bold leading-tight text-foreground sm:text-base">
                                <span>{opt.name}</span>
                                {opt.badge && (
                                  <span className="rounded bg-primary px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-primary-foreground">
                                    {opt.badge}
                                  </span>
                                )}
                              </span>
                              <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground sm:text-xs">
                                {opt.eta} · Saída de {DISPATCH_ORIGIN}
                              </span>
                            </span>
                            <span className="shrink-0 whitespace-nowrap text-right text-sm font-extrabold tabular-nums sm:text-base">
                              {opt.price === 0 ? <span className="text-success">Grátis</span> : formatBRL(opt.price)}
                            </span>
                          </Button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              <Button type="submit" variant="checkout" size="xl" className="col-span-6" disabled={loading}>
                Continuar
              </Button>
            </form>
          </StepCard>

          <StepCard number={3} title="Pagamento" hint={stateOf(3) === "open" ? "Escolha Pix (aprovação imediata) ou cartão de crédito em até 5x — o preço é o mesmo." : "Preencha os passos anteriores para escolher o pagamento."} state={stateOf(3)}>
            <div className="space-y-4">
              <div role="radiogroup" aria-label="Forma de pagamento" className="space-y-4 pt-3">
                <MethodOption
                  selected={method === "pix"}
                  onSelect={() => { setMethod("pix"); setPayError(""); }}
                  icon={<PixIcon className="size-5 text-primary" />}
                  title="Pix"
                  subtitle="QR Code e Copia e Cola"
                  price={formatBRL(pixSummary.total)}
                  badge={
                    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-success px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide text-success-foreground shadow-sm">
                      <Zap className="size-3" aria-hidden="true" /> Aprovação imediata
                    </span>
                  }
                />
                <MethodOption
                  selected={method === "card"}
                  onSelect={() => { setMethod("card"); setPayError(""); }}
                  icon={<CreditCard className="size-5 text-primary" aria-hidden="true" />}
                  title="Cartão de crédito"
                  subtitle={`Preço cheio sem desconto · Em até ${MAX_INSTALLMENTS}x de ${formatBRL(cardSummary.total / MAX_INSTALLMENTS)} sem juros`}
                  price={formatBRL(cardSummary.total)}
                />
              </div>

              <label className={`flex cursor-pointer items-start gap-2.5 rounded-xl border-2 border-dashed p-3.5 transition-colors sm:gap-3 sm:p-4 ${hasBump ? "border-success bg-success-soft" : "border-primary/40 bg-primary-soft/50"}`}>
                <input type="checkbox" checked={hasBump} onChange={toggleBump} className="mt-1 size-5 shrink-0 accent-[var(--color-success)]" />
                <img src={thumb(BUMP.image)} alt="" width="64" height="64" className="size-14 shrink-0 rounded-lg bg-surface object-contain sm:size-16" />
                <span className="min-w-0 flex-1 text-xs leading-snug sm:text-sm">
                  <span className="block text-[11px] font-extrabold uppercase tracking-wide text-primary sm:text-xs">Adicione ao seu pedido</span>
                  <span className="mt-0.5 block font-bold">Sim! Quero +1 pacote Crocá Rubi (250 g)</span>
                  <span className="mt-0.5 block text-muted-foreground tabular-nums">
                    {method === "card" ? (
                      <>
                        Por <strong className="text-foreground">{formatBRL(BUMP.price)}</strong>, o mesmo preço do site.
                      </>
                    ) : (
                      <>
                        Por <strong className="text-success">{formatBRL(BUMP.price)}</strong>, o mesmo preço do site. Experimente o sabor de cacau rubi.
                      </>
                    )}
                  </span>
                </span>
              </label>

              {method === "pix" ? (
                <ul className="space-y-1 text-xs text-muted-foreground sm:text-sm">
                  <li>• O código Pix aparece na próxima tela, pronto para pagar no app do seu banco.</li>
                  <li>• Seu pedido é aprovado na hora, assim que o pagamento é feito.</li>
                </ul>
              ) : (
                <div className="grid grid-cols-6 gap-3 rounded-xl border border-border bg-surface p-3.5 sm:gap-4 sm:p-4">
                  <div className="col-span-6 rounded-lg border border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                    <strong className="text-foreground">Cartão de crédito:</strong> o valor cobrado é o mesmo do Pix ({formatBRL(cardSummary.subtotal)} + frete), em até 5x.
                  </div>
                  <div className="relative col-span-6">
                    {cardField("number", "Número do cartão", { inputMode: "numeric", autoComplete: "cc-number", placeholder: "0000 0000 0000 0000" })}
                    {brand && (
                      <span className="pointer-events-none absolute right-3 top-[38px] rounded bg-primary-soft px-1.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-primary">
                        {brand}
                      </span>
                    )}
                  </div>
                  {cardField("holder", "Nome impresso no cartão", { autoComplete: "cc-name", placeholder: "Como está no cartão", className: "col-span-6" })}
                  {cardField("expiry", "Validade", { inputMode: "numeric", autoComplete: "cc-exp", placeholder: "MM/AA", className: "col-span-3" })}
                  {cardField("cvv", "CVV", { inputMode: "numeric", autoComplete: "cc-csc", placeholder: brand === "amex" ? "0000" : "000", className: "col-span-3" })}
                  <div className="col-span-6">
                    <label className="mb-1.5 block text-sm font-semibold" htmlFor="co-installments">
                      Parcelas
                    </label>
                    <select id="co-installments" value={installments} onChange={(e) => setInstallments(Number(e.target.value))} className="co-input w-full">
                      {Array.from({ length: MAX_INSTALLMENTS }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>
                          {n}x de {formatBRL(cardSummary.total / n)} sem juros
                        </option>
                      ))}
                    </select>
                  </div>
                  <p className="col-span-6 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Lock className="size-3.5 shrink-0" aria-hidden="true" /> Seus dados são criptografados e não ficam salvos no site.
                  </p>
                </div>
              )}
              {payError && (
                <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive">
                  {payError}
                </p>
              )}
              {method === "pix" ? (
                <Button variant="pay" size="xl" onClick={pay} disabled={submitting}>
                  {submitting ? <Loader2 className="animate-spin" aria-hidden="true" /> : <PixIcon />}
                  {submitting ? "Gerando Pix…" : `Pagar ${formatBRL(pixSummary.total)} com Pix`}
                </Button>
              ) : (
                <Button variant="pay" size="xl" onClick={pay} disabled={submitting}>
                  {submitting ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Lock aria-hidden="true" />}
                  {submitting ? "Processando…" : `Pagar ${installments}x de ${formatBRL(cardSummary.total / installments)}`}
                </Button>
              )}
            </div>
          </StepCard>

          <MobileSummary {...summaryProps} />
        </div>

        <div className="lg:sticky lg:top-6">
          <OrderSummary {...summaryProps} />
        </div>
      </div>
    </Shell>
  );
}

function MethodOption(props: {
  selected: boolean;
  onSelect: () => void;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  price: string;
  badge?: React.ReactNode;
}) {
  const tone = props.selected ? "border-primary bg-primary-soft" : "border-border bg-card hover:border-primary/50";
  return (
    <Button variant="ghost" type="button" role="radio" aria-checked={props.selected} onClick={props.onSelect} className={`relative flex h-auto w-full whitespace-normal items-center gap-2.5 rounded-xl border-2 px-3.5 py-3 text-left transition-colors sm:gap-3 sm:px-4 sm:py-3.5 ${tone}`}>
      {props.badge && <span className="absolute -top-3 right-3">{props.badge}</span>}
      <span className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${props.selected ? "border-primary" : "border-muted-foreground/40"}`} aria-hidden="true">
        {props.selected && <span className="size-2.5 rounded-full bg-primary" />}
      </span>
      <span className="shrink-0">{props.icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block whitespace-nowrap text-sm font-bold leading-tight sm:text-base">{props.title}</span>
        <span className="block text-sm font-extrabold text-primary tabular-nums sm:hidden">{props.price}</span>
        <span className="block text-xs leading-snug text-muted-foreground">{props.subtitle}</span>
      </span>
      <span className="hidden shrink-0 whitespace-nowrap font-extrabold tabular-nums sm:block">{props.price}</span>
    </Button>
  );
}

function focusFirst(errs: FieldErrors) {
  const first = Object.keys(errs)[0];
  if (first) setTimeout(() => document.getElementById(`co-${first}`)?.focus(), 0);
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <CheckoutHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-3.5 py-4 sm:px-4 sm:py-6 md:py-10">{children}</main>
      <CheckoutFooter />
    </div>
  );
}
