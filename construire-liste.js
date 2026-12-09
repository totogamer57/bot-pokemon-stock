// Construit produits.json : cherche les produits cartes Pokémon (FR) chez Auchan / Leclerc / JouéClub
// et met un prix max = prix public selon le type. Lancer : node construire-liste.js
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { verifier } from './stock.js';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const get = async (u) => (await fetch(u, { headers: { 'User-Agent': UA, 'Accept-Language': 'fr-FR' } })).text();
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

import { typer, normal, EXCLURE } from './types.js';

const recherches = ['pokemon coffret dresseur elite', 'pokemon display', 'pokemon coffret', 'pokemon tripack', 'pokemon duopack',
  'pokemon booster', 'pokemon bundle', 'pokemon mini tin', 'pokemon pokebox', 'pokemon ultra premium', 'pokemon coffret premium'];
const liens = new Set([
  'https://www.joueclub.fr/pokemon/pokemon-coffret-ex-special-collection-5-boosters-2-cartes-promos-sir-1-cartes-promo-0196214109186.html',
  'https://www.joueclub.fr/pokemon/pokemon-coffret-premium-eaux-florissantes-0196214123526.html',
  'https://www.joueclub.fr/pokemon/pokemon-coffret-collection-premium-ampibidou-ex-de-mashynn-0196214109322.html',
  'https://www.joueclub.fr/pokemon/pokemon-coffret-ultra-premium-mega-dracaufeu-x-ex-0196214116931.html',
  'https://www.joueclub.fr/pokemon/pokemon-coffret-mega-kangourex-ex-0196214116870.html',
  'https://www.joueclub.fr/jeux-de-societe/pokemon-mega-evolution-05-pack-portfolio-booster-5407009610257.html',
]);
for (const k of recherches) {
  const q = encodeURIComponent(k);
  for (const m of (await get(`https://www.auchan.fr/recherche?text=${q}`)).matchAll(/href="(\/[^"]*\/pr-[^"]+)"/g)) liens.add('https://www.auchan.fr' + m[1]);
  for (const m of (await get(`https://www.e.leclerc/recherche?q=${q}`)).matchAll(/"(\/fp\/[^"#?]+)/g)) liens.add('https://www.e.leclerc' + m[1]);
  await pause(800);
}
// on garde la liste actuelle (et tes ajouts / prix modifiés à la main), on ajoute seulement les nouveaux produits
const produits = existsSync('produits.json') ? JSON.parse(readFileSync('produits.json', 'utf8')) : [];
// vus.json = liens déjà écartés (pas des cartes, import...), pour ne pas les relire à chaque passage
const vus = new Set(existsSync('vus.json') ? JSON.parse(readFileSync('vus.json', 'utf8')) : []);
const connus = new Set([...produits.map((p) => p.url), ...vus]);
const avant = produits.length;
for (const url of liens) {
  if (connus.has(url)) continue;
  if (!/pokemon|pok-mon/i.test(url) || EXCLURE.test(normal(url))) { vus.add(url); continue; }
  try {
    const i = await verifier(url);
    const t = typer(i.nom ?? '');
    if (!t) { vus.add(url); continue; }
    const nom = i.nom.replace(/\s*\|.*$/, '').replace(/ au meilleur prix$/i, '').replace(/^(Asmodee|POKEMON|Pokemon)\s+/i, '');
    produits.push({ nom, type: t.type, url, prixMax: t.prixMax });
    console.log(`${i.enStock && i.prix <= t.prixMax ? '🟢' : '🔴'} ${String(i.prix).padStart(7)} € (max ${t.prixMax}) ${t.type} — ${nom}`);
  } catch (e) {
    console.log(`⚠️ ${url} : ${e.message}`);
  }
  await pause(1200);
}
produits.sort((a, b) => a.type.localeCompare(b.type) || a.nom.localeCompare(b.nom));
writeFileSync('produits.json', JSON.stringify(produits, null, 2) + '\n');
console.log(`\n${produits.length} produits écrits dans produits.json`);
