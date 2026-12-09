// Messages Discord via webhook (partagé par verif.js et navigateur.js)
const { DISCORD_WEBHOOK, ROLE_ID } = process.env;
export const euros = (p) => (p == null ? '?' : `${p.toFixed(2).replace('.', ',')} €`);
export const site = (url) => new URL(url).hostname.replace(/^www\./, '');
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

// les messages partent un par un (Discord limite à ~5 messages / 2 s)
let file = Promise.resolve();
export const envoyer = (corps) => (file = file.then(async () => {
  if (!DISCORD_WEBHOOK) return;
  const r = await fetch(DISCORD_WEBHOOK, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'Stock Pokémon', ...corps }),
  });
  await pause(800);
  if (!r.ok) throw new Error(`webhook Discord refusé (${r.status})`);
}));

export const alerter = (p, info) => envoyer({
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
});
