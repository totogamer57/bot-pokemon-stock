// Lit une page produit et dit si l'article est dispo, et à quel prix.
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const DISPO = ['InStock', 'LimitedAvailability', 'PreOrder', 'OnlineOnly'];

const decoder = (s) => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(d)).replaceAll('&amp;', '&').replaceAll('&apos;', "'").replaceAll('&quot;', '"');

// shortcut: on prend la 1re mention schema.org de la page (= le produit principal sur les sites testés) ;
// si un site met d'abord des produits "similaires", il faudra un sélecteur propre à ce site.
export function lireStock(html) {
  const etat = html.match(/schema\.org\\?\/(InStock|OutOfStock|PreOrder|BackOrder|SoldOut|Discontinued|LimitedAvailability|OnlineOnly|InStoreOnly)/)?.[1] ?? null;
  const p = html.match(/"price"\s*:\s*"?(\d+(?:[.,]\d+)?)/) ?? html.match(/itemprop="price"[^>]*content="(\d+(?:[.,]\d+)?)"/);
  const nom = html.match(/<meta[^>]+property="og:title"[^>]+content="([^"]+)"/)?.[1] ?? html.match(/<title[^>]*>([^<]+)/)?.[1];
  const img = html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/)?.[1] ?? html.match(/"image"\s*:\s*\[?\s*"(https?:[^"]+)"/)?.[1];
  return {
    etat,
    image: img ? img.replaceAll('\\/', '/').replaceAll('&amp;', '&') : null,
    enStock: DISPO.includes(etat),
    prix: p ? Number(p[1].replace(',', '.')) : null,
    nom: nom ? decoder(nom).trim().slice(0, 120) : null,
  };
}

export async function verifier(url) {
  const r = await fetch(url, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'fr-FR,fr;q=0.9', Accept: 'text/html' },
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) throw new Error(`le site répond ${r.status}${r.status === 403 ? ' (il bloque les robots)' : r.status === 429 ? ' (trop de requêtes, ça repassera)' : ''}`);
  const info = lireStock(await r.text());
  if (!info.etat) throw new Error('stock introuvable sur la page (site pas compatible ?)');
  return info;
}
