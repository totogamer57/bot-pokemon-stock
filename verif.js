// Une vérification de tous les produits de produits.json, alerte via webhook Discord.
// Lancé toutes les 5 min par GitHub (.github/workflows/stock.yml).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { verifier } from './stock.js';

const { DISCORD_WEBHOOK, ROLE_ID } = process.env;
const produits = JSON.parse(readFileSync('produits.json', 'utf8'));
const etat = existsSync('etat.json') ? JSON.parse(readFileSync('etat.json', 'utf8')) : {};
const euros = (p) => (p == null ? '?' : `${p.toFixed(2).replace('.', ',')} €`);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const site = (url) => new URL(url).hostname.replace(/^www\./, '');

// les alertes partent une par une (Discord limite à ~5 messages / 2 s)
let file = Promise.resolve();
const alerter = (p, info) => (file = file.then(async () => {
  const r = await fetch(DISCORD_WEBHOOK, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'Stock Pokémon',
      content: ROLE_ID ? `<@&${ROLE_ID}>` : undefined,
      embeds: [{
        title: `🟢 EN STOCK : ${p.nom ?? info.nom}`.slice(0, 250), url: p.url, color: 0xffcb05,
        fields: [
          { name: 'Magasin', value: site(p.url), inline: true },
          { name: 'Prix', value: euros(info.prix), inline: true },
          { name: 'Type', value: p.type ?? '—', inline: true },
          { name: 'État', value: info.etat === 'PreOrder' ? 'Précommande' : 'Disponible', inline: true },
          { name: 'Lien', value: `[👉 Acheter ici](${p.url})` },
        ],
        image: info.image ? { url: info.image } : undefined,
        timestamp: new Date().toISOString(),
      }],
    }),
  });
  await pause(800);
  if (!r.ok) throw new Error(`webhook Discord refusé (${r.status})`);
}));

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
