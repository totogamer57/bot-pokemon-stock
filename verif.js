// Une vérification de tous les produits de produits.json, alerte via webhook Discord.
// Lancé toutes les 5 min par GitHub (.github/workflows/stock.yml).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { verifier } from './stock.js';

const { DISCORD_WEBHOOK, ROLE_ID } = process.env;
const produits = JSON.parse(readFileSync('produits.json', 'utf8'));
const etat = existsSync('etat.json') ? JSON.parse(readFileSync('etat.json', 'utf8')) : {};
const euros = (p) => (p == null ? '?' : `${p.toFixed(2).replace('.', ',')} €`);

for (const p of produits) {
  try {
    const info = await verifier(p.url);
    const ok = info.enStock && (!p.prixMax || (info.prix != null && info.prix <= p.prixMax));
    console.log(`${ok ? '🟢' : '🔴'} ${info.etat} ${euros(info.prix)} — ${info.nom}`);
    if (ok && !etat[p.url] && DISCORD_WEBHOOK) {
      const r = await fetch(DISCORD_WEBHOOK, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'Stock Pokémon',
          content: ROLE_ID ? `<@&${ROLE_ID}>` : undefined,
          embeds: [{
            title: `🟢 EN STOCK : ${p.nom ?? info.nom}`.slice(0, 250), url: p.url, color: 0xffcb05,
            fields: [
              { name: 'Magasin', value: new URL(p.url).hostname.replace(/^www\./, ''), inline: true },
              { name: 'Prix', value: euros(info.prix), inline: true },
              { name: 'État', value: info.etat === 'PreOrder' ? 'Précommande' : 'Disponible', inline: true },
            ],
            timestamp: new Date().toISOString(),
          }],
        }),
      });
      if (!r.ok) throw new Error(`webhook Discord refusé (${r.status})`);
    }
    etat[p.url] = ok; // une seule alerte par retour en stock
  } catch (e) {
    console.log(`⚠️ ${p.url} : ${e.message}`); // erreur = on garde l'ancien état
  }
  await new Promise((r) => setTimeout(r, 2000));
}
writeFileSync('etat.json', JSON.stringify(etat, null, 2) + '\n');
