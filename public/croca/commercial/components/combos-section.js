// Módulo isolado: Catálogo expandido de Kits e Combos (500 g, 750 g, 1,25 kg, 1,75 kg e 2,5 kg)
// com variações de quantidade e sabores — todos com visualização real das embalagens.

import { COMBO_KITS, DEFAULT_COUPON, findKit, formatBRL, priceBundle } from "../offers-core.js";
import { addBundleToCart, esc } from "../cart-bridge.js";

const FILTER_TABS = [
  { id: "all", label: "Todos os kits" },
  { id: "500g", label: "2 pacotes (500 g)" },
  { id: "750g", label: "3 pacotes (750 g)" },
  { id: "1250g", label: "5 pacotes (1,25 kg)" },
  { id: "bulk", label: "1,75 kg e 2,5 kg" },
  { id: "zero", label: "Zero & Vegano" },
];

function renderComboVisual(combo) {
  if (combo.image) {
    return `<img class="cm-combo-card__single-img" src="${esc(combo.image)}" alt="${esc(combo.title)}" width="600" height="600" loading="lazy">`;
  }

  // Expand items into individual pouch thumbnails (up to 5 shown in a clean studio fan)
  const pouches = [];
  for (const entry of combo.items) {
    const kit = findKit(entry.id);
    if (!kit) continue;
    for (let i = 0; i < entry.qty; i++) {
      pouches.push(kit);
    }
  }

  const visible = pouches.slice(0, 5);
  const count = visible.length;
  const imgsHtml = visible
    .map(
      (kit, idx) =>
        `<img class="cm-collage__img cm-collage__img--${idx + 1}" src="${esc(kit.image)}" alt="${
          idx === 0 ? esc(combo.title) : ""
        }" width="260" height="260" loading="lazy">`,
    )
    .join("");

  return `<div class="cm-collage cm-collage--${count}">${imgsHtml}</div>`;
}

export function mountCombosSection(afterSectionEl) {
  if (!afterSectionEl || document.getElementById("kits-e-combos")) return null;

  const section = document.createElement("section");
  section.className = "section cm-section";
  section.id = "kits-e-combos";
  section.setAttribute("aria-labelledby", "titulo-combos-cm");

  let activeFilter = "all";

  function render() {
    const filtered =
      activeFilter === "all"
        ? COMBO_KITS
        : COMBO_KITS.filter((c) => c.category === activeFilter);

    const filterHtml = FILTER_TABS.map(
      (tab) => `
        <button
          type="button"
          class="cm-filter-pill ${tab.id === activeFilter ? "is-active" : ""}"
          data-cm-filter="${esc(tab.id)}"
          aria-pressed="${tab.id === activeFilter ? "true" : "false"}"
        >${esc(tab.label)}</button>`,
    ).join("");

    const cardsHtml = filtered
      .map((combo) => {
        const pricing = priceBundle(combo.items);
        const chips = combo.items
          .map((entry) => {
            const kit = findKit(entry.id);
            if (!kit) return "";
            const qtyPrefix = entry.qty > 1 ? `${entry.qty}× ` : "";
            return `<span class="cm-combo-card__chip"><img src="${esc(kit.image)}" alt="" width="20" height="20" loading="lazy">${esc(qtyPrefix + kit.title)}</span>`;
          })
          .join("");

        const tags = combo.tags
          .map((t) => {
            const green = /grátis|zero|vegano/i.test(t) ? " tag--green" : "";
            return `<span class="tag${green}">${esc(t)}</span>`;
          })
          .join("");

        return `
          <article class="cm-combo-card">
            <div class="cm-combo-card__media">
              ${renderComboVisual(combo)}
              <span class="cm-combo-card__eyebrow">${esc(combo.eyebrow)}</span>
            </div>
            <div class="cm-combo-card__body">
              <div class="card__tags">${tags}</div>
              <h3>${esc(combo.title)}</h3>
              <p class="cm-combo-card__desc">${esc(combo.description)}</p>
              <div class="cm-combo-card__thumbs">${chips}</div>
              <div class="cm-combo-card__pricing">
                <div>
                  <span class="cm-combo-card__now">${formatBRL(pricing.subtotal)}</span>
                </div>
                <div class="cm-combo-card__pix">
                  Pix ou cartão em até 5x<br>
                  Correios Grátis · ${formatBRL(pricing.unitBase)}/pct
                </div>
              </div>
              <button type="button" class="btn btn--primary cm-combo-card__btn" data-cm-combo="${esc(combo.id)}">
                Adicionar kit ao carrinho
              </button>
            </div>
          </article>`;
      })
      .join("");

    section.innerHTML = `
      <div class="wrap center">
        <span class="eyebrow">Kits &amp; Combos por quantidade e sabor</span>
        <h2 id="titulo-combos-cm">Escolha seu kit pronto — de <em>500 g a 2,5 kg</em>.</h2>
        <p class="lead">Mais combinações de sabores e quantidades com todas as embalagens de 250 g visíveis. Todos contam com <strong>Correios Grátis</strong> e o mesmo preço no Pix ou no cartão em até 5x.</p>
        <div class="cm-milestones" aria-label="Escada de vantagens progressivas">
          <div class="cm-milestone">
            <span class="cm-milestone__step">750 g · 3 pacotes</span>
            <strong>Trio para provar</strong>
            <p>Leve 3 sabores diferentes por R$ 96,90 (10% no kit) com Correios Grátis.</p>
          </div>
          <div class="cm-milestone">
            <span class="cm-milestone__step">1,25 kg · 5 pacotes</span>
            <strong>Degustação para dividir</strong>
            <p>Cinco sabores no mesmo envio com Correios Grátis.</p>
          </div>
          <div class="cm-milestone">
            <span class="cm-milestone__step">1,75 kg a 2,5 kg · 7 a 10 pacotes</span>
            <strong>Coleção completa &amp; Família</strong>
            <p>Todos os sabores clássicos e zero açúcar para ter sempre no armário.</p>
          </div>
        </div>
        <div class="cm-filter-bar" role="group" aria-label="Filtrar kits por tamanho ou perfil">${filterHtml}</div>
      </div>
      <div class="wrap cm-combo-grid">${cardsHtml}</div>`;
  }

  section.addEventListener("click", (e) => {
    const filterBtn = e.target.closest("[data-cm-filter]");
    if (filterBtn) {
      activeFilter = filterBtn.dataset.cmFilter;
      render();
      return;
    }

    const btn = e.target.closest("[data-cm-combo]");
    if (!btn) return;
    const combo = COMBO_KITS.find((c) => c.id === btn.dataset.cmCombo);
    if (!combo) return;
    addBundleToCart(combo.items);
  });

  afterSectionEl.insertAdjacentElement("afterend", section);
  render();
  return section;
}
