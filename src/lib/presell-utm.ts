/**
 * Captura todos os parâmetros da query string atual (ex.: utm_source, utm_campaign,
 * utm_content, fbclid, ttclid) e os anexa automaticamente a qualquer link de saída
 * para a loja oficial https://www.croca.shop/ sem perder fragmentos (#comprar).
 */

export const CROCA_STORE_BASE_URL = "https://www.croca.shop/";
export const CROCA_STORE_BUY_URL = "https://www.croca.shop/#comprar";

export function getCurrentQueryString(): string {
  if (typeof window === "undefined") {
    return "";
  }
  return window.location.search || "";
}

export function buildStoreUrl(targetUrl: string, currentSearch?: string): string {
  const rawSearch = currentSearch !== undefined ? currentSearch : getCurrentQueryString();
  if (!rawSearch || rawSearch === "?") {
    return targetUrl;
  }

  try {
    const destination = new URL(targetUrl);
    const incomingParams = new URLSearchParams(rawSearch.startsWith("?") ? rawSearch.slice(1) : rawSearch);

    incomingParams.forEach((value, key) => {
      if (key && value !== "") {
        destination.searchParams.set(key, value);
      }
    });

    return destination.toString();
  } catch {
    const hashIndex = targetUrl.indexOf("#");
    const basePart = hashIndex >= 0 ? targetUrl.slice(0, hashIndex) : targetUrl;
    const hashPart = hashIndex >= 0 ? targetUrl.slice(hashIndex) : "";
    const normalizedSearch = rawSearch.startsWith("?") ? rawSearch.slice(1) : rawSearch;
    const separator = basePart.includes("?") ? "&" : "?";
    return `${basePart}${separator}${normalizedSearch}${hashPart}`;
  }
}
