// Módulo isolado: Kits Presenteáveis + Cartão Dedicatória personalizado.

import { DEFAULT_COUPON, GIFT_KITS, formatBRL, priceBundle } from "../offers-core.js";
import { addBundleToCart, esc, loadGiftNote, saveGiftNote } from "../cart-bridge.js";

export function mountGiftKitsSection(afterSectionEl) {
  if (!afterSectionEl || document.getElementById("kits-presenteaveis")) return null;

  const section = document.createElement("section");
  section.className = "section cm-section";
  section.id = "kits-presenteaveis";
  section.setAttribute("aria-labelledby", "titulo-presentes-cm");

  const saved = loadGiftNote() || {
    to: "",
    from: "",
    message: "Um mimo crocante e doce para deixar o seu dia mais especial!",
  };

  const cardsHtml = GIFT_KITS.map((gift) => {
    const pricing = priceBundle(gift.items);
    return `
      <article class="cm-gift-card">
        <div class="cm-gift-card__media">
          <img src="${esc(gift.image)}" alt="${esc(gift.title)}" width="600" height="450" loading="lazy">
          <span class="cm-combo-card__eyebrow">${esc(gift.badge)}</span>
        </div>
        <div class="cm-gift-card__body">
          <span class="cm-gift-card__occasion">${esc(gift.occasion)}</span>
          <h3>${esc(gift.title)}</h3>
          <p class="cm-combo-card__desc">${esc(gift.description)}</p>
          <div class="cm-combo-card__pricing">
            <div>
              <span class="cm-combo-card__now">${formatBRL(pricing.subtotal)}</span>
            </div>
            <div class="cm-combo-card__pix">
              Pix ou cartão em até 5x<br>
              Correios Grátis
            </div>
          </div>
          <button type="button" class="btn btn--primary cm-combo-card__btn" data-cm-gift="${esc(gift.id)}">
            Adicionar kit presente
          </button>
        </div>
      </article>`;
  }).join("");

  section.innerHTML = `
    <div class="wrap">
      <div class="center">
        <span class="eyebrow">Kits presenteáveis</span>
        <h2 id="titulo-presentes-cm">Um presente diferente, <em>pronto para surpreender</em>.</h2>
        <p class="lead">Pacotes selados que não amassam, não precisam de geladeira e chegam lindos para entregar em qualquer ocasião.</p>
      </div>

      <div class="cm-gift-grid">${cardsHtml}</div>

      <div class="cm-gift-note" aria-label="Personalizar cartão dedicatória">
        <div>
          <span class="eyebrow" style="margin-bottom:6px">Toque pessoal opcional</span>
          <h3 style="margin:0 0 6px">Escreva sua mensagem de presente</h3>
          <p style="margin:0;font-size:.88rem;color:var(--color-muted)">Personalize a dedicatória abaixo para copiar e enviar junto com o presente ou por WhatsApp.</p>
          <div class="cm-gift-note__fields">
            <label class="cm-gift-note__field">
              Para
              <input type="text" name="gift_to" maxlength="40" placeholder="Ex.: Ana" value="${esc(saved.to)}">
            </label>
            <label class="cm-gift-note__field">
              De
              <input type="text" name="gift_from" maxlength="40" placeholder="Ex.: Lucas" value="${esc(saved.from)}">
            </label>
            <label class="cm-gift-note__field is-full">
              Mensagem
              <textarea name="gift_msg" rows="2" maxlength="160" placeholder="Escreva um recado carinhoso">${esc(saved.message)}</textarea>
            </label>
          </div>
        </div>
        <div>
          <div class="cm-gift-preview">
            <div class="cm-gift-preview__label">Prévia do cartão Crocá</div>
            <p class="cm-gift-preview__msg" data-cm-gift-preview-msg>“${esc(saved.message)}”</p>
            <p class="cm-gift-preview__sig" data-cm-gift-preview-sig></p>
          </div>
          <button type="button" class="btn btn--ghost btn--block" style="margin-top:10px;min-height:42px;font-size:.86rem" data-cm-copy-note>
            Copiar mensagem do cartão
          </button>
        </div>
      </div>
    </div>`;

  function updatePreview() {
    const to = section.querySelector('[name="gift_to"]')?.value.trim() || "";
    const from = section.querySelector('[name="gift_from"]')?.value.trim() || "";
    const message =
      section.querySelector('[name="gift_msg"]')?.value.trim() ||
      "Um mimo crocante e doce para deixar o seu dia mais especial!";
    saveGiftNote({ to, from, message });

    const msgEl = section.querySelector("[data-cm-gift-preview-msg]");
    const sigEl = section.querySelector("[data-cm-gift-preview-sig]");
    if (msgEl) msgEl.textContent = `“${message}”`;
    if (sigEl) {
      const parts = [];
      if (to) parts.push(`Para: ${to}`);
      if (from) parts.push(`De: ${from}`);
      sigEl.textContent = parts.length ? parts.join(" · ") : "Com carinho · Crocá";
    }
  }

  section.addEventListener("input", (e) => {
    if (e.target.matches('[name="gift_to"], [name="gift_from"], [name="gift_msg"]')) {
      updatePreview();
    }
  });

  section.addEventListener("click", async (e) => {
    const giftBtn = e.target.closest("[data-cm-gift]");
    if (giftBtn) {
      const gift = GIFT_KITS.find((g) => g.id === giftBtn.dataset.cmGift);
      if (gift) addBundleToCart(gift.items);
      return;
    }

    const copyBtn = e.target.closest("[data-cm-copy-note]");
    if (copyBtn) {
      const note = loadGiftNote() || saved;
      const lines = [
        note.to ? `Para: ${note.to}` : "",
        `“${note.message}”`,
        note.from ? `Com carinho, ${note.from}` : "",
      ].filter(Boolean);
      try {
        await navigator.clipboard.writeText(lines.join("\n"));
        const original = copyBtn.textContent;
        copyBtn.textContent = "Mensagem copiada ✓";
        setTimeout(() => {
          copyBtn.textContent = original;
        }, 1800);
      } catch {
        /* ignore clipboard restrictions */
      }
    }
  });

  afterSectionEl.insertAdjacentElement("afterend", section);
  updatePreview();
  return section;
}
