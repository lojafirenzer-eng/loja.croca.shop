// Módulo isolado: Recomendações Inteligentes de Compra.
// Atualiza dinamicamente conforme o sabor escolhido no hero e os itens no carrinho.

import { findKit, formatBRL, getRecommendations } from "../offers-core.js";
import {
  addBundleToCart,
  esc,
  getSelectedFlavorId,
  onCartChanged,
  onFlavorSelected,
  readCartState,
} from "../cart-bridge.js";

export function mountRecommendationsSection(afterSectionEl) {
  if (!afterSectionEl || document.getElementById("recomendacoes")) return null;

  const section = document.createElement("section");
  section.className = "section--tight cm-section";
  section.id = "recomendacoes";
  section.setAttribute("aria-labelledby", "titulo-recomendacoes-cm");

  let activeFlavorId = getSelectedFlavorId();
  let cartItems = readCartState().items;

  function render() {
    const activeFlavor = findKit(activeFlavorId);
    const recs = getRecommendations(activeFlavorId, cartItems, 3);

    const cards = recs
      .map(
        ({ kit, reason }) => `
          <article class="cm-rec-card">
            <img src="${esc(kit.image)}" alt="Crocá ${esc(kit.title)}" width="72" height="72" loading="lazy">
            <div class="cm-rec-card__info">
              <h3>${esc(kit.title)}</h3>
              <p class="cm-rec-card__reason">${esc(reason)}</p>
              <div class="cm-rec-card__foot">
                <span class="cm-rec-card__price">${formatBRL(kit.price)}</span>
                <button type="button" class="btn btn--ghost cm-rec-card__add" data-cm-rec-add="${esc(kit.id)}">
                  + Adicionar
                </button>
              </div>
            </div>
          </article>`,
      )
      .join("");

    section.innerHTML = `
      <div class="wrap">
        <div class="cm-recs-box">
          <div class="cm-recs-head">
            <div>
              <span class="eyebrow" style="margin-bottom:6px">Recomendações para combinar</span>
              <h2 id="titulo-recomendacoes-cm">Combina com o seu Crocá <em>${esc(activeFlavor?.title || "Ao Leite")}</em></h2>
            </div>
            <p style="margin:0;font-size:.88rem;color:var(--color-muted)">Adicione 3 pacotes no total e libere frete grátis automaticamente.</p>
          </div>
          <div class="cm-recs-grid">${cards}</div>
        </div>
      </div>`;
  }

  section.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cm-rec-add]");
    if (!btn) return;
    addBundleToCart([{ id: btn.dataset.cmRecAdd, qty: 1 }]);
  });

  afterSectionEl.insertAdjacentElement("afterend", section);
  render();

  onFlavorSelected((flavorId) => {
    activeFlavorId = flavorId;
    render();
  });

  onCartChanged((state) => {
    cartItems = state.items;
    render();
  });

  return section;
}
