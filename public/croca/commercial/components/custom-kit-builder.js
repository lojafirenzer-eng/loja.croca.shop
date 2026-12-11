// Módulo isolado: Montador de Kit Personalizado (3, 5 ou 7 pacotes).

import {
  CUSTOM_KIT_SIZES,
  DEFAULT_COUPON,
  KITS,
  evaluateCustomKit,
  findKit,
  formatBRL,
} from "../offers-core.js";
import { addBundleToCart, esc } from "../cart-bridge.js";

export function mountCustomKitBuilder(afterSectionEl) {
  if (!afterSectionEl || document.getElementById("monte-seu-kit")) return null;

  const section = document.createElement("section");
  section.className = "section section--rose cm-section";
  section.id = "monte-seu-kit";
  section.setAttribute("aria-labelledby", "titulo-kit-personalizado-cm");

  let targetSize = 3;
  let selections = { "croca-leite": 1, "croca-rubi": 1, "croca-limao": 1 };

  function applyPreset(kind) {
    if (kind === "clear") {
      selections = {};
    } else if (kind === "zero") {
      selections =
        targetSize === 3
          ? { "croca-zero-preto": 2, "croca-zero-branco": 1 }
          : targetSize === 5
            ? { "croca-zero-preto": 3, "croca-zero-branco": 2 }
            : { "croca-zero-preto": 4, "croca-zero-branco": 3 };
    } else if (kind === "favorites") {
      if (targetSize === 3) {
        selections = { "croca-leite": 1, "croca-rubi": 1, "croca-limao": 1 };
      } else if (targetSize === 5) {
        selections = {
          "croca-leite": 1,
          "croca-branco": 1,
          "croca-rubi": 1,
          "croca-limao": 1,
          "croca-70": 1,
        };
      } else {
        selections = Object.fromEntries(KITS.map((k) => [k.id, 1]));
      }
    }
    render();
  }

  function render() {
    const state = evaluateCustomKit(selections, targetSize);

    const tabsHtml = CUSTOM_KIT_SIZES.map(
      (s) => `
        <button
          type="button"
          class="cm-size-tab ${s.size === targetSize ? "is-active" : ""}"
          data-cm-size="${s.size}"
          aria-pressed="${s.size === targetSize ? "true" : "false"}"
        >${esc(s.label)}</button>`,
    ).join("");

    const flavorsHtml = KITS.map((kit) => {
      const qty = selections[kit.id] || 0;
      const canAdd = state.selectedCount < targetSize;
      return `
        <div class="cm-slot-card ${qty > 0 ? "has-qty" : ""}">
          <img src="${esc(kit.image)}" alt="${esc(kit.title)}" width="84" height="84" loading="lazy">
          <span class="cm-slot-card__name">${esc(kit.title)}</span>
          <div class="cm-stepper" role="group" aria-label="Quantidade de ${esc(kit.title)}">
            <button type="button" data-cm-step="-1" data-id="${esc(kit.id)}" ${qty <= 0 ? "disabled" : ""} aria-label="Remover ${esc(kit.title)}">−</button>
            <output aria-live="polite">${qty}</output>
            <button type="button" data-cm-step="1" data-id="${esc(kit.id)}" ${!canAdd ? "disabled" : ""} aria-label="Adicionar ${esc(kit.title)}">+</button>
          </div>
        </div>`;
    }).join("");

    const selectedItemsHtml = state.entries.length
      ? state.entries
          .map((e) => {
            const kit = findKit(e.id);
            return `<li><span>${e.qty}× ${esc(kit?.title || e.id)}</span><strong>${formatBRL((kit?.price || 0) * e.qty)}</strong></li>`;
          })
          .join("")
      : `<li><span>Escolha ${targetSize} pacotes ao lado para montar seu mix</span></li>`;

    const statusLine = state.isComplete
      ? `Kit completo (${state.selectedCount}/${targetSize}) · Frete grátis garantido!`
      : `Faltam ${state.remaining} ${state.remaining === 1 ? "pacote" : "pacotes"} para completar seu kit (${state.selectedCount}/${targetSize}).`;

    section.innerHTML = `
      <div class="wrap">
        <div class="center">
          <span class="eyebrow">Kit personalizado</span>
          <h2 id="titulo-kit-personalizado-cm">Monte o seu <em>mix do seu jeito</em>.</h2>
          <p class="lead">Escolha o tamanho do kit e combine livremente qualquer um dos 7 sabores — todos os kits já garantem frete grátis.</p>
        </div>

        <div class="cm-builder">
          <div>
            <div class="cm-builder__controls">
              <div class="cm-size-tabs" role="group" aria-label="Tamanho do kit">${tabsHtml}</div>
              <div class="cm-presets">
                <button type="button" class="cm-preset-btn" data-cm-preset="favorites">Preencher favoritos</button>
                <button type="button" class="cm-preset-btn" data-cm-preset="zero">Só Zero Açúcar</button>
                <button type="button" class="cm-preset-btn" data-cm-preset="clear">Limpar</button>
              </div>
            </div>
            <div class="cm-builder__flavors">${flavorsHtml}</div>
          </div>

          <aside class="cm-builder__summary" aria-label="Resumo do kit personalizado">
            <h3>Seu Kit (${state.selectedCount}/${targetSize})</h3>
            <p style="margin:0;font-size:.84rem;color:var(--color-muted)">${esc(statusLine)}</p>
            <div class="cm-progress-bar" aria-hidden="true">
              <div class="cm-progress-bar__fill" style="width:${Math.round(state.progress * 100)}%"></div>
            </div>
            <ul class="cm-selected-list">${selectedItemsHtml}</ul>
            <div class="cm-summary-rows">
              <div class="cm-summary-row"><span>Subtotal (${state.selectedCount} pct)</span><span>${formatBRL(state.pricing.subtotal)}</span></div>
              <div class="cm-summary-row"><span>Frete</span><strong style="color:var(--color-success)">${state.pricing.freeShipping ? "Grátis" : "Grátis com 3+ pct"}</strong></div>
              <div class="cm-summary-row is-save"><span>Com cupom ${DEFAULT_COUPON} (15%)</span><span>${formatBRL(state.pricing.totalWithCoupon)}</span></div>
              <div class="cm-summary-row is-total"><span>Total no carrinho</span><span>${formatBRL(state.pricing.subtotal)}</span></div>
            </div>
            <button
              type="button"
              class="btn btn--primary btn--block"
              data-cm-add-custom-kit
              ${state.selectedCount === 0 ? "disabled" : ""}
            >
              ${state.isComplete ? `Adicionar kit de ${targetSize} pacotes` : `Adicionar ${state.selectedCount} ${state.selectedCount === 1 ? "pacote" : "pacotes"} ao carrinho`}
            </button>
          </aside>
        </div>
      </div>`;
  }

  section.addEventListener("click", (e) => {
    const sizeBtn = e.target.closest("[data-cm-size]");
    if (sizeBtn) {
      const nextSize = Number(sizeBtn.dataset.cmSize);
      targetSize = nextSize;
      // Trim overflow cleanly if shrinking kit size
      let total = Object.values(selections).reduce((a, b) => a + b, 0);
      if (total > targetSize) {
        const next = {};
        let budget = targetSize;
        for (const [id, qty] of Object.entries(selections)) {
          if (budget <= 0) break;
          const take = Math.min(qty, budget);
          if (take > 0) {
            next[id] = take;
            budget -= take;
          }
        }
        selections = next;
      }
      render();
      return;
    }

    const presetBtn = e.target.closest("[data-cm-preset]");
    if (presetBtn) {
      applyPreset(presetBtn.dataset.cmPreset);
      return;
    }

    const stepBtn = e.target.closest("[data-cm-step]");
    if (stepBtn) {
      const id = stepBtn.dataset.id;
      const delta = Number(stepBtn.dataset.cmStep);
      const state = evaluateCustomKit(selections, targetSize);
      const cur = selections[id] || 0;
      if (delta > 0 && state.selectedCount >= targetSize) return;
      const next = Math.max(0, cur + delta);
      if (next === 0) delete selections[id];
      else selections[id] = next;
      render();
      return;
    }

    const addBtn = e.target.closest("[data-cm-add-custom-kit]");
    if (addBtn) {
      const state = evaluateCustomKit(selections, targetSize);
      if (state.entries.length) {
        addBundleToCart(state.entries);
      }
    }
  });

  afterSectionEl.insertAdjacentElement("afterend", section);
  render();
  return section;
}
