// Non-invasive integration bridge between isolated commercial modules and the
// existing Crocá storefront (site.js) & cart drawer (ps-cart.js).
// Never creates a second cart or duplicates checkout/payment state.

import { findKit, normalizeCoupon, PRODUCT_NAME } from "../../cart/cart-core.js";

const STORAGE_KEY = "ps-cart-v1";
const GIFT_NOTE_KEY = "croca-gift-note-v1";

/**
 * Reads the authoritative cart state managed by ps-cart.js (read-only).
 */
export function readCartState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      items: Array.isArray(raw.items) ? raw.items : [],
      coupon: raw.coupon === "" ? "" : normalizeCoupon(raw.coupon) || "",
      cep: raw.cep || "",
    };
  } catch {
    return { items: [], coupon: "", cep: "" };
  }
}

/**
 * Adds one or more { id, qty } items through the existing ps-cart.js capture-phase
 * `.js-addtocart[data-kit]` handler so ps-cart.js updates its own internal state,
 * persists localStorage, updates badges, and opens the real cart drawer.
 */
export function addBundleToCart(entries) {
  const valid = (entries || []).filter((e) => e && e.id && Number(e.qty) > 0);
  if (!valid.length) return false;

  const proxy = document.createElement("button");
  proxy.type = "button";
  proxy.className = "js-addtocart";
  proxy.dataset.cmBundle = "1";
  proxy.setAttribute("aria-hidden", "true");
  proxy.tabIndex = -1;
  proxy.style.cssText =
    "position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;";
  document.body.appendChild(proxy);

  try {
    for (const entry of valid) {
      const count = Math.min(20, Math.max(1, Math.floor(Number(entry.qty))));
      proxy.dataset.kit = entry.id;
      for (let i = 0; i < count; i++) {
        proxy.click();
      }
    }
  } finally {
    proxy.remove();
  }

  // Emit one consolidated TikTok AddToCart event for the entire bundle/kit
  try {
    const ttq = window.ttq;
    if (ttq && typeof ttq.track === "function") {
      const contents = [];
      let value = 0;
      for (const entry of valid) {
        const kit = findKit(entry.id);
        const quantity = Math.min(20, Math.max(1, Math.floor(Number(entry.qty))));
        if (!kit) continue;
        contents.push({
          content_id: kit.id,
          content_type: "product",
          content_name: `${PRODUCT_NAME} (${kit.title} · ${kit.dose})`,
          quantity,
          price: kit.price,
        });
        value += kit.price * quantity;
      }
      if (contents.length) {
        const eventId = `addtocart-${typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : Date.now()}`;
        ttq.track("AddToCart", { contents, value: Math.round(value * 100) / 100, currency: "BRL" }, { event_id: eventId });
      }
    }
  } catch {
    /* tracking must never interrupt cart */
  }

  window.dispatchEvent(new CustomEvent("croca:cart-updated"));
  return true;
}

/**
 * Reads the currently selected flavor ID from the existing hero flavor picker.
 */
export function getSelectedFlavorId() {
  return (
    document.querySelector("[data-flavor-picker] .flavor.is-selected")?.dataset?.kit ||
    "croca-leite"
  );
}

/**
 * Updates the existing hero quantity output element without replacing any listener.
 */
export function setHeroQuantity(qty) {
  const out = document.querySelector("[data-qty-value]");
  if (!out) return false;
  const clamped = Math.min(20, Math.max(1, Math.floor(Number(qty) || 1)));
  out.textContent = String(clamped);
  return true;
}

/**
 * Observes flavor selection changes on the existing [data-flavor-picker].
 */
export function onFlavorSelected(callback) {
  const picker = document.querySelector("[data-flavor-picker]");
  if (!picker) return () => {};

  let last = getSelectedFlavorId();
  const notify = () => {
    const next = getSelectedFlavorId();
    if (next !== last) {
      last = next;
      callback(next);
    }
  };

  const mo = new MutationObserver(notify);
  mo.observe(picker, { attributes: true, subtree: true, attributeFilter: ["class", "aria-checked"] });
  return () => mo.disconnect();
}

/**
 * Observes cart updates via badge mutations and custom events.
 */
export function onCartChanged(callback) {
  let lastSnapshot = "";
  const emit = () => {
    const state = readCartState();
    const snap = JSON.stringify(state);
    if (snap !== lastSnapshot) {
      lastSnapshot = snap;
      callback(state);
    }
  };

  const observers = [];
  const badge = document.querySelector(".js-cart-widget-amount");
  if (badge) {
    const mo = new MutationObserver(emit);
    mo.observe(badge, { childList: true, characterData: true, subtree: true });
    observers.push(mo);
  }

  const onStorage = (e) => {
    if (!e.key || e.key === STORAGE_KEY) emit();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener("croca:cart-updated", emit);

  return () => {
    observers.forEach((mo) => mo.disconnect());
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("croca:cart-updated", emit);
  };
}

/**
 * Saves optional gift card dedication in sessionStorage (kept isolated from ps-cart-v1).
 */
export function saveGiftNote(note) {
  try {
    sessionStorage.setItem(GIFT_NOTE_KEY, JSON.stringify(note));
  } catch {
    /* ignore storage limits */
  }
}

export function loadGiftNote() {
  try {
    return JSON.parse(sessionStorage.getItem(GIFT_NOTE_KEY) || "null");
  } catch {
    return null;
  }
}

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[c]);
