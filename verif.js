// Une vérification de tous les produits de produits.json, alerte via webhook Discord.
// Lancé toutes les 5 min par GitHub (.github/workflows/stock.yml).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { verifier } from './stock.js';
import { alerter, euros, site } from './alerte.js';

const { DISCORD_WEBHOOK } = process.env;
const produits = JSON.parse(readFileSync('produits.json', 'utf8'));
const etat = existsSync('etat.json') ? JSON.parse(readFileSync('etat.json', 'utf8')) : {};
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

async function controler(p) {
  try {
    const info = await verifier(p.url);
    const ok = info.enStock && (!p.prixMax || (info.prix != null && info.prix <= p.prixMax));
    console.log(`${ok ? '🟢' : '🔴'} ${info.etat} ${euros(info.prix)} (max ${p.prixMax ?? '-'}) — ${p.nom ?? info.nom}`);
    if (ok && !etat[p.url] && DISCORD_WEBHOOK) await alerter(p, info);
    etat[p.url] = ok; // une seule alerte par retour en stock
  } catch (e) {
    console.log(`⚠️ ${p.url} : ${e.message}`); // erreur = on garde l'ancien état
  }
}

// un magasin à la fois par site (on ne le mitraille pas), mais les sites en parallèle
const parSite = Object.groupBy(produits, (p) => site(p.url));
await Promise.all(Object.values(parSite).map(async (liste) => {
  for (const p of liste) { await controler(p); await pause(1500); }
}));
writeFileSync('etat.json', JSON.stringify(etat, null, 2) + '\n');
