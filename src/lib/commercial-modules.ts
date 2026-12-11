// Injects the isolated commercial modules (kits, combos, progressive offers,
// recommendations, and cart add-on offers) without modifying any original HTML page.
// Os pop-ups de saída (recovery-engine) foram desligados: não são mais carregados nas páginas.

const COMMERCIAL_TAGS =
  '<link rel="stylesheet" href="/croca/commercial/commercial.css"><script type="module" src="/croca/commercial/index.js"></script>';

export function injectCommercialModules(html: string): string {
  if (html.includes("/croca/commercial/index.js")) return html;
  const i = html.lastIndexOf("</body>");
  return i === -1 ? html + COMMERCIAL_TAGS : html.slice(0, i) + COMMERCIAL_TAGS + html.slice(i);
}
