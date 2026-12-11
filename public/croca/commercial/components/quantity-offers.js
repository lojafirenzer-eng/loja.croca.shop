// Módulo isolado: Seletor visual de oferta por quantidade (1, 2 e 3 pacotes) com imagens reais.
// Sincroniza diretamente com o seletor de quantidade original para que o botão
// nativo "Adicionar ao carrinho" leve exatamente a opção escolhida.

import { buildProgressiveTiers, findKit, formatBRL, DEFAULT_COUPON } from "../offers-core.js";
import {
  esc,
  getSelectedFlavorId,
  onFlavorSelected,
  setHeroQuantity,
} from "../cart-bridge.js";

function readHeroQuantity() {
  const n = parseInt(document.querySelector("[data-qty-value]")?.textContent || "1", 10);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

function renderPackStack(imageSrc, count, flavorTitle) {
  const imgs = [];
  for (let i = 0; i < count; i++) {
    imgs.push(
      `<img class="cm-pack-visual__img cm-pack-visual__img--${i + 1}" src="${esc(imageSrc)}" alt="${
        i === 0 ? esc(`Crocá ${flavorTitle}`) : ""
      }" width="64" height="64" loading="lazy">`,
    );
  }
  return `<span class="cm-pack-visual cm-pack-visual--${count}" aria-hidden="true">${imgs.join("")}</span>`;
}

export function mountQuantityOffers(qtyRowEl) {
  if (!qtyRowEl || document.querySelector("[data-cm-quantity-offers]")) return;

  const container = document.createElement("div");
  container.className = "cm-qty-offers";
  container.setAttribute("data-cm-quantity-offers", "");
  container.setAttribute("aria-label", "Escolha a quantidade de pacotes");

  let currentFlavorId = getSelectedFlavorId();
  let selectedQty = readHeroQuantity();

  function render() {
    const tiers = buildProgressiveTiers(currentFlavorId);
    const flavor = findKit(currentFlavorId) || { title: "Ao Leite", image: "/croca/embalagens/leite.webp?v=3" };
    const active = tiers.find((t) => t.qty === selectedQty) || null;

    const cards = tiers
      .map((t) => {
        const isSel = t.qty === selectedQty;
        const unitLabel = t.pricing.freeShipping
          ? `${formatBRL(t.pricing.unitWithCoupon)}/pct c/ ${DEFAULT_COUPON}`
          : `${formatBRL(t.pricing.unitBase)}/pct`;

        return `
          <button
            type="button"
            class="cm-tier cm-tier--visual ${isSel ? "is-selected" : ""} ${t.highlight ? "is-highlight" : ""}"
            data-cm-tier-qty="${t.qty}"
            aria-pressed="${isSel ? "true" : "false"}"
          >
            ${t.badge ? `<span class="cm-tier__badge">${esc(t.badge)}</span>` : ""}
            ${renderPackStack(flavor.image, t.packsVisual, flavor.title)}
            <span class="cm-tier__label">${esc(t.label)}</span>
            <span class="cm-tier__weight">${esc(t.weightLabel)}</span>
            <span class="cm-tier__old">${formatBRL(t.pricing.oldSubtotal)}</span>
            <span class="cm-tier__price">${formatBRL(t.pricing.subtotal)}</span>
            <span class="cm-tier__unit ${t.pricing.freeShipping ? "is-free" : ""}">${esc(unitLabel)}</span>
            <span class="cm-tier__sub">${esc(t.subtitle)}</span>
          </button>`;
      })
      .join("");

    let footerMsg = "";
    if (active && active.qty === 3) {
      footerMsg = `<strong>3 pacotes (750 g) selecionados</strong> · <strong>Frete grátis</strong> + ${DEFAULT_COUPON} (${formatBRL(active.pricing.totalWithCoupon)} no Pix). Clique em <strong>Adicionar ao carrinho</strong> abaixo.`;
    } else if (active && active.qty === 2) {
      footerMsg = `<strong>2 pacotes (500 g) selecionados</strong> · dica: com 3 pacotes você libera <strong>frete grátis</strong> (economiza R$ 9,90).`;
    } else if (active && active.qty === 1) {
      footerMsg = `<strong>1 pacote (250 g) selecionado</strong> · leve 3 pacotes e economize R$ 9,90 no frete + 15% no cupom <strong>${DEFAULT_COUPON}</strong>.`;
    } else {
      footerMsg = `<strong>${selectedQty} pacotes (${selectedQty * 250} g) selecionados</strong> · clique em <strong>Adicionar ao carrinho</strong> abaixo.`;
    }

    container.innerHTML = `
      <div class="cm-qty-offers__head">
        <p class="cm-qty-offers__title">Escolha sua oferta (${esc(flavor.title)})</p>
        <span class="cm-qty-offers__hint">3 pct = Frete grátis</span>
      </div>
      <div class="cm-tiers cm-tiers--3" role="group" aria-label="Ofertas de 1, 2 ou 3 pacotes">${cards}</div>
      <p class="cm-qty-offers__note">${footerMsg}</p>`;
  }

  container.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cm-tier-qty]");
    if (!btn) return;
    const nextQty = Number(btn.dataset.cmTierQty);
    if (!Number.isFinite(nextQty) || nextQty <= 0) return;
    selectedQty = nextQty;
    setHeroQuantity(nextQty);
    render();
  });

  // Insert right ABOVE the original .qty-row so the buyer picks 1/2/3 packs
  // and then clicks the native "Adicionar ao carrinho" button right below.
  qtyRowEl.insertAdjacentElement("beforebegin", container);
  render();

  onFlavorSelected((flavorId) => {
    currentFlavorId = flavorId;
    render();
  });

  // Stay synced when the shopper clicks the original +/- quantity controls
  const qtyOutput = document.querySelector("[data-qty-value]");
  if (qtyOutput) {
    const mo = new MutationObserver(() => {
      const q = readHeroQuantity();
      if (q !== selectedQty) {
        selectedQty = q;
        render();
      }
    });
    mo.observe(qtyOutput, { childList: true, characterData: true, subtree: true });
  }
}
