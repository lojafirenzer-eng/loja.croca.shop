// Bootstrapper isolado dos módulos comerciais da loja Crocá.
// Cada módulo é inicializado de forma independente e protegida (fail-safe)
// para nunca interferir no funcionamento original do site.

import { mountHeroVideo } from "./components/hero-video.js";
import { mountCombosSection } from "./components/combos-section.js";
import { mountGiftKitsSection } from "./components/gift-kits.js";
import { mountCartOffersObserver } from "./components/cart-offers.js";

function safeMount(fn) {
  try {
    return fn();
  } catch (err) {
    console.warn("[croca-commercial] módulo ignorado:", err);
    return null;
  }
}

function initCommercialModules() {
  // 1. Ofertas adicionais no carrinho (funciona em todas as páginas com o drawer)
  safeMount(() => mountCartOffersObserver());

  // 2. Vídeo principal tocando assim que o cliente entra na página do produto
  safeMount(() => mountHeroVideo());

  // 3. Módulos comerciais da página principal do produto (montados apenas se os marcos existirem)
  const anchorSection = document.getElementById("sabores") || document.getElementById("como-e-feito");
  if (anchorSection) {
    const combosEl = safeMount(() => mountCombosSection(anchorSection)) || anchorSection;
    safeMount(() => mountGiftKitsSection(combosEl));
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initCommercialModules);
} else {
  initCommercialModules();
}
