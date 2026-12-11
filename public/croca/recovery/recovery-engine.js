// Crocá Smart Exit & Recovery Storefront Runtime (8-Cycle Engine)
// Preserves existing storefront, cart (ps-cart-v1), and native /checkout flow.
// Never triggers on /checkout, /admin/*, or after purchase; never blocks page exit.

import {
  DEFAULT_FLAVOR_ID,
  createEmptyHistory,
  createEmptySession,
  getCalendarDayKey,
  isSuppressedPath,
  prepareDirectCheckoutCart,
  recordCampaignShownInMemory,
  selectEligibleCampaign,
} from "./recovery-core.js";

const CART_KEY = "ps-cart-v1";
const VISITOR_KEY = "croca-recovery-vid-v1";
const SESSION_ID_KEY = "croca-recovery-sid-v1";
const HISTORY_KEY = "croca-recovery-history-v1";
const SESSION_STATE_KEY = "croca-recovery-session-v1";
const PURCHASED_KEY = "croca-purchased-v1";

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatBRL(value) {
  return "R$ " + Number(value || 0).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function getOrCreateId(storage, key, prefix) {
  try {
    const existing = storage.getItem(key);
    if (existing && existing.length >= 6) return existing;
    const id = `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    storage.setItem(key, id);
    return id;
  } catch {
    return `${prefix}_${Date.now().toString(36)}`;
  }
}

function readCart() {
  try {
    const raw = JSON.parse(localStorage.getItem(CART_KEY) || "{}");
    return {
      items: Array.isArray(raw.items) ? raw.items : [],
      coupon: raw.coupon ?? null,
      cep: typeof raw.cep === "string" ? raw.cep : "",
      pix: raw.pix ?? null,
      recovery: raw.recovery ?? null,
    };
  } catch {
    return { items: [], coupon: null, cep: "", pix: null, recovery: null };
  }
}

function saveCart(nextCart) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(nextCart));
  } catch {
    /* ignore storage errors */
  }
}

function getCartCount(cart) {
  return (cart.items || []).reduce((sum, i) => sum + Math.max(0, Number(i.qty || 0)), 0);
}

function getCartSubtotalApprox(cart) {
  return Math.round(getCartCount(cart) * 35.89 * 100) / 100;
}

function hasPurchasedLocally() {
  try {
    return Boolean(localStorage.getItem(PURCHASED_KEY));
  } catch {
    return false;
  }
}

function loadHistory() {
  const now = Date.now();
  const today = getCalendarDayKey(now);
  try {
    const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || "null");
    if (raw && typeof raw === "object") {
      const hist = { ...createEmptyHistory(now), ...raw, hasPurchased: Boolean(raw.hasPurchased || hasPurchasedLocally()) };
      if (hist.lastVisitDay !== today) {
        hist.visitCount = Number(hist.visitCount || 1) + 1;
        hist.lastVisitDay = today;
      }
      localStorage.setItem(HISTORY_KEY, JSON.stringify(hist));
      return hist;
    }
  } catch {
    /* ignore */
  }
  const fresh = createEmptyHistory(now);
  fresh.hasPurchased = hasPurchasedLocally();
  saveHistory(fresh);
  return fresh;
}

function saveHistory(history) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch {
    /* ignore */
  }
}

function loadSession() {
  try {
    const raw = JSON.parse(sessionStorage.getItem(SESSION_STATE_KEY) || "null");
    if (raw && typeof raw === "object") {
      return { ...createEmptySession(), ...raw };
    }
  } catch {
    /* ignore */
  }
  const fresh = createEmptySession();
  saveSession(fresh);
  return fresh;
}

function saveSession(session) {
  try {
    sessionStorage.setItem(SESSION_STATE_KEY, JSON.stringify(session));
  } catch {
    /* ignore */
  }
}

function detectSelectedFlavor(history) {
  const active = document.querySelector(".cr-flavor-btn.is-active, .cr-flavor-card.is-active, [data-kit].is-active");
  const fromDom = active?.getAttribute("data-kit") || active?.getAttribute("data-flavor");
  if (fromDom && fromDom.startsWith("croca-")) return fromDom;
  const cart = readCart();
  if (cart.items.length > 0 && cart.items[0]?.id?.startsWith("croca-")) return cart.items[0].id;
  return history?.lastFlavorId || DEFAULT_FLAVOR_ID;
}

function isMobileViewport() {
  return window.innerWidth < 768;
}

function initRecoveryEngine() {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (isSuppressedPath(window.location.pathname)) return;
  if (hasPurchasedLocally()) return;

  const visitorId = getOrCreateId(localStorage, VISITOR_KEY, "v");
  const sessionId = getOrCreateId(sessionStorage, SESSION_ID_KEY, "s");
  let history = loadHistory();
  let session = loadSession();
  let config = null;
  let activeModal = null;
  let activeCampaign = null;
  let selectedKitId = null;

  // Increment visit count once per fresh browser session so Cycle 07 can detect repeat visits accurately.
  if (!session.visitCounted) {
    if (history.visitCount >= 1 && session.startedAt) {
      if (history.priorOffersSeenCount > 0 || history.abandonedCartAt) {
        history.visitCount = Number(history.visitCount || 1) + 1;
        saveHistory(history);
      }
    }
    session.visitCounted = true;
    saveSession(session);
  }

  function sendEvent(event, extra = {}) {
    const cart = readCart();
    const payload = {
      event,
      visitorId,
      sessionId,
      campaignId: extra.campaignId ?? null,
      tokenId: extra.tokenId ?? null,
      cartValueBrl: extra.cartValueBrl ?? getCartSubtotalApprox(cart),
      discountBrl: extra.discountBrl ?? 0,
      itemCount: extra.itemCount ?? getCartCount(cart),
      device: isMobileViewport() ? "mobile" : "desktop",
      path: window.location.pathname || "/",
    };
    try {
      void fetch("/api/public/recovery/events", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
        keepalive: true,
      }).catch(() => {});
    } catch {
      /* analytics must never block UX */
    }
  }

  function closeModal(reason) {
    if (!activeModal) return;
    const camp = activeCampaign;
    activeModal.remove();
    activeModal = null;
    activeCampaign = null;
    selectedKitId = null;
    document.removeEventListener("keydown", onKeyDown);
    if (reason === "rejected" && camp) {
      sendEvent("offer_rejected", { campaignId: camp.id });
    }
  }

  function onKeyDown(e) {
    if (e.key === "Escape") closeModal("rejected");
  }

  async function acceptActiveOffer(btn) {
    if (!activeCampaign || !config) return;
    const camp = activeCampaign;
    btn.disabled = true;
    const originalText = btn.textContent;
    btn.textContent = "Aplicando oferta...";

    const errorEl = activeModal?.querySelector("[data-cr-rec-error]");
    if (errorEl) errorEl.hidden = true;

    const cart = readCart();
    const flavorId = detectSelectedFlavor(history);
    let chosenKit = null;
    if (camp.isAovUpsell && Array.isArray(config.aovKits) && config.aovKits.length > 0) {
      chosenKit = config.aovKits.find((k) => k.id === selectedKitId) || config.aovKits[0];
    }

    const itemsPayload = chosenKit
      ? chosenKit.items.map((i) => ({ id: i.id, qty: i.qty }))
      : cart.items.length > 0
        ? cart.items.map((i) => ({ id: i.id, qty: i.qty }))
        : [{ id: flavorId, qty: 1 }];

    try {
      const res = await fetch("/api/public/recovery/offer", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          visitorId,
          campaignId: camp.id,
          items: itemsPayload,
          ...(chosenKit ? { aovKitId: chosenKit.id } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.token) {
        throw new Error(data.error || "Não foi possível ativar sua oferta agora.");
      }

      const updatedCart = prepareDirectCheckoutCart(
        cart,
        flavorId,
        data,
        chosenKit ? chosenKit.items : null,
      );
      saveCart(updatedCart);

      const finalItemCount = getCartCount(updatedCart);
      const approxSubtotal = Math.round(finalItemCount * 35.89 * 100) / 100;
      const approxDiscount = Math.round(approxSubtotal * (Number(data.discountPct || 0) / 100) * 100) / 100;

      sendEvent("offer_accepted", {
        campaignId: camp.id,
        tokenId: data.tokenId,
        cartValueBrl: approxSubtotal,
        discountBrl: approxDiscount,
        itemCount: finalItemCount,
      });
      sendEvent("discount_applied", {
        campaignId: camp.id,
        tokenId: data.tokenId,
        cartValueBrl: approxSubtotal,
        discountBrl: approxDiscount,
        itemCount: finalItemCount,
      });
      sendEvent("checkout_redirected", {
        campaignId: camp.id,
        tokenId: data.tokenId,
        cartValueBrl: approxSubtotal,
        discountBrl: approxDiscount,
        itemCount: finalItemCount,
      });

      closeModal("accepted");
      window.location.assign("/checkout");
    } catch (err) {
      btn.disabled = false;
      btn.textContent = originalText;
      if (errorEl) {
        errorEl.textContent = err instanceof Error ? err.message : "Não foi possível ativar sua oferta.";
        errorEl.hidden = false;
      }
    }
  }

  function renderModal(campaign) {
    if (activeModal) return;
    activeCampaign = campaign;

    const kits = campaign.isAovUpsell && Array.isArray(config.aovKits) ? config.aovKits : [];
    if (kits.length > 0) {
      selectedKitId = kits[kits.length - 1]?.id || kits[0]?.id || null;
    }

    const backdrop = document.createElement("div");
    backdrop.className = "cr-rec-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-labelledby", "cr-rec-title");

    const heroImage = campaign.isAovUpsell
      ? "/croca/embalagens/linha-completa.webp?v=3"
      : "/croca/embalagens/mix-3-sabores.webp?v=3";

    const kitsHtml =
      kits.length > 0
        ? `<div class="cr-rec-kits" role="radiogroup" aria-label="Escolha seu kit Crocá">
            ${kits
              .map(
                (kit) => `
              <button type="button" class="cr-rec-kit ${kit.id === selectedKitId ? "is-selected" : ""}" data-kit-id="${esc(kit.id)}" role="radio" aria-checked="${kit.id === selectedKitId ? "true" : "false"}">
                <span class="cr-rec-kit-radio" aria-hidden="true"></span>
                <span class="cr-rec-kit-info">
                  <span class="cr-rec-kit-name">${esc(kit.name)}</span>
                  <span class="cr-rec-kit-sub">${esc(kit.subtitle)}</span>
                </span>
                <span class="cr-rec-kit-price">
                  <span class="cr-rec-kit-old">${esc(formatBRL(kit.regularTotalBrl))}</span>
                  <span class="cr-rec-kit-now">${esc(formatBRL(kit.finalTotalBrl))}</span>
                  <span class="cr-rec-kit-save">${esc(kit.discountPct)}% OFF · Econ. ${esc(formatBRL(kit.savingsBrl))}</span>
                </span>
              </button>`,
              )
              .join("")}
          </div>`
        : "";

    const discountDisplay = campaign.isAovUpsell
      ? `ATÉ ${esc(Math.max(...kits.map((k) => k.discountPct), campaign.discountPct))}% OFF`
      : `${esc(campaign.discountPct)}% OFF`;

    backdrop.innerHTML = `
      <div class="cr-rec-dialog">
        <button type="button" class="cr-rec-close" data-cr-rec-close aria-label="Fechar oferta">&times;</button>
        <span class="cr-rec-kicker">${esc(campaign.badgeText || "Crocá · Oferta especial")}</span>
        <div class="cr-rec-hero">
          <img src="${esc(heroImage)}" alt="Embalagens Crocá 250 g" width="400" height="148" loading="eager" />
        </div>
        <h2 id="cr-rec-title" class="cr-rec-title">${esc(campaign.headline)}</h2>
        <div class="cr-rec-discount">${discountDisplay}</div>
        <p class="cr-rec-sub">${esc(campaign.subheadline)}</p>
        <p class="cr-rec-body">${esc(campaign.body)}</p>
        ${kitsHtml}
        <button type="button" class="cr-rec-cta" data-cr-rec-accept>${esc(campaign.ctaLabel)}</button>
        <p class="cr-rec-note">Oferta individual aplicada automaticamente no checkout Pix. Não acumulável.</p>
        <p class="cr-rec-error" data-cr-rec-error hidden></p>
        <button type="button" class="cr-rec-dismiss" data-cr-rec-dismiss>${esc(campaign.dismissLabel || "Não, obrigado. Continuar navegando.")}</button>
      </div>
    `;

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal("rejected");
    });
    backdrop.querySelector("[data-cr-rec-close]")?.addEventListener("click", () => closeModal("rejected"));
    backdrop.querySelector("[data-cr-rec-dismiss]")?.addEventListener("click", () => closeModal("rejected"));
    backdrop.querySelector("[data-cr-rec-accept]")?.addEventListener("click", (e) => {
      void acceptActiveOffer(e.currentTarget);
    });

    backdrop.querySelectorAll("[data-kit-id]").forEach((kitBtn) => {
      kitBtn.addEventListener("click", () => {
        selectedKitId = kitBtn.getAttribute("data-kit-id");
        backdrop.querySelectorAll("[data-kit-id]").forEach((other) => {
          const isSel = other.getAttribute("data-kit-id") === selectedKitId;
          other.classList.toggle("is-selected", isSel);
          other.setAttribute("aria-checked", isSel ? "true" : "false");
        });
      });
    });

    document.body.appendChild(backdrop);
    activeModal = backdrop;
    document.addEventListener("keydown", onKeyDown);

    const updated = recordCampaignShownInMemory(campaign.id, history, session, Date.now());
    history = updated.history;
    session = updated.session;
    saveHistory(history);
    saveSession(session);

    sendEvent("offer_impression", { campaignId: campaign.id });
  }

  function tryTrigger(triggerName) {
    if (!config || activeModal) return;
    if (isSuppressedPath(window.location.pathname) || hasPurchasedLocally()) return;

    const cart = readCart();
    const cartCount = getCartCount(cart);
    const context = {
      pathname: window.location.pathname,
      cartCount,
      viewedProduct: session.viewedProduct,
    };

    // Always log exit_intent_detected for both treatment & control groups so control-group lift is measurable.
    if (triggerName === "exit_intent" || triggerName === "cart_abandon" || triggerName === "product_abandon") {
      sendEvent("exit_intent_detected");
    }

    const eligible = selectEligibleCampaign(triggerName, context, config, history, session, Date.now());
    if (!eligible) return;

    renderModal(eligible);
  }

  // Track flavor/product engagement without modifying storefront markup.
  document.addEventListener("click", (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;

    const flavorEl = target.closest("[data-kit], .cr-flavor-btn, .cr-thumb");
    if (flavorEl) {
      session.viewedProduct = true;
      const fid = flavorEl.getAttribute("data-kit");
      if (fid && fid.startsWith("croca-")) {
        history.lastFlavorId = fid;
        saveHistory(history);
      }
      saveSession(session);
    }

    // Detect cart drawer dismissal without proceeding to checkout (Cycle 04 / Cycle 06).
    const drawerClose = target.closest(".ps-cart-close, .ps-cart-backdrop");
    if (drawerClose) {
      const cart = readCart();
      const count = getCartCount(cart);
      if (count > 0) {
        history.abandonedCartAt = Date.now();
        saveHistory(history);
        session.cartClosedWithoutCheckout = true;
        saveSession(session);
        window.setTimeout(() => {
          const latestCount = getCartCount(readCart());
          if (latestCount === 1) tryTrigger("single_pack_cart");
          else if (latestCount > 1) tryTrigger("cart_abandon");
        }, 650);
      }
    }
  });

  // Track cart additions to mark abandonedCartAt if visitor later leaves without purchasing.
  window.addEventListener("ps-cart:updated", () => {
    const count = getCartCount(readCart());
    if (count > 0) {
      history.abandonedCartAt = Date.now();
      saveHistory(history);
    }
  });

  // Fetch public server config & attach non-intrusive triggers.
  const flavorParam = encodeURIComponent(detectSelectedFlavor(history));
  void fetch(`/api/public/recovery/config?visitorId=${encodeURIComponent(visitorId)}&flavor=${flavorParam}`)
    .then((r) => (r.ok ? r.json() : null))
    .then((loaded) => {
      if (!loaded || !Array.isArray(loaded.campaigns)) return;
      config = loaded;

      // Mark product viewed once user scrolls meaningfully into the page.
      let maxScrollY = 0;
      let lastScrollY = window.scrollY;
      let lastScrollTime = Date.now();

      window.addEventListener(
        "scroll",
        () => {
          const y = window.scrollY;
          const now = Date.now();
          if (y > maxScrollY) maxScrollY = y;
          if (y > 260 && !session.viewedProduct) {
            session.viewedProduct = true;
            saveSession(session);
          }

          // Mobile-safe exit intent: rapid upward scroll toward browser address bar after engaging with page.
          if (
            config.enableMobileTriggers &&
            isMobileViewport() &&
            maxScrollY > 360 &&
            lastScrollY - y >= 240 &&
            now - lastScrollTime <= 350 &&
            now - session.startedAt >= 8000
          ) {
            tryTrigger("exit_intent");
          }

          lastScrollY = y;
          lastScrollTime = now;
        },
        { passive: true },
      );

      // Desktop exit intent: mouse exits top viewport edge after at least 5 seconds on page.
      document.addEventListener("mouseout", (e) => {
        if (isMobileViewport()) return;
        if (e.relatedTarget || e.toElement) return;
        if (e.clientY > 10) return;
        if (Date.now() - session.startedAt < 5000) return;
        tryTrigger("exit_intent");
      });

      // Gentle tab-return trigger (never blocks switching tabs).
      let hiddenAt = 0;
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") {
          hiddenAt = Date.now();
          if (getCartCount(readCart()) > 0) {
            history.abandonedCartAt = Date.now();
            saveHistory(history);
          }
        } else if (document.visibilityState === "visible" && hiddenAt > 0 && Date.now() - hiddenAt >= 12000) {
          hiddenAt = 0;
          const count = getCartCount(readCart());
          if (count > 0) tryTrigger("cart_return");
          else tryTrigger("last_chance_return");
        }
      });

      // Cycle 02 — Hesitation timer (default 40s without adding to cart).
      const cycle2 = config.campaigns.find((c) => c.id === "cycle-02-indecision");
      if (cycle2 && cycle2.enabled) {
        const delayMs = Math.max(10, Number(cycle2.delaySeconds || 40)) * 1000;
        window.setTimeout(() => {
          if (getCartCount(readCart()) === 0) {
            tryTrigger("indecision_40s");
          }
        }, delayMs);
      }

      // Returning visitor triggers (Cycle 08 next-day, Cycle 05 cart return, Cycle 07 last chance).
      const today = getCalendarDayKey(Date.now());
      const cartCountNow = getCartCount(readCart());
      if (history.firstVisitDay && history.firstVisitDay !== today) {
        window.setTimeout(() => tryTrigger("returning_next_day"), 4000);
      } else if (history.abandonedCartAt && cartCountNow > 0) {
        window.setTimeout(() => tryTrigger("cart_return"), 3200);
      } else if (history.visitCount >= 2 && history.priorOffersSeenCount >= 1) {
        window.setTimeout(() => tryTrigger("last_chance_return"), 5000);
      }
    })
    .catch(() => {
      /* storefront works normally if recovery config is unreachable */
    });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initRecoveryEngine, { once: true });
} else {
  initRecoveryEngine();
}
