// Surveillance sur TON PC, dans un vrai navigateur Edge visible, des magasins qui bloquent les robots
// (King Jouet, Fnac, Cultura, Carrefour, Smyths Toys). Lancer : npm run navigateur
// Vérification anti-robot (CAPTCHA) : le bot ne la contourne JAMAIS. Il te prévient sur Discord,
// laisse l'onglet ouvert, tu la fais toi-même (sur le PC ou depuis ton tel via Bureau à distance Chrome),
// puis il reprend tout seul. Les autres magasins continuent pendant ce temps.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { lireStock } from './stock.js';
import { typer, normal } from './types.js';
import { alerter, envoyer, euros } from './alerte.js';

const MINUTES = Number(process.env.INTERVALLE_MINUTES) || 5;
const LIEN_PC = 'https://remotedesktop.google.com/access'; // Bureau à distance Chrome (à installer une fois)
const TOUS = [
  { nom: 'King Jouet', lien: /king-jouet\.com\/jeu-jouet\/.*\/ref-\d+-[^/]+\.htm$/,
    recherches: [1, 2, 3].map((n) => `https://www.king-jouet.com/jeux-jouets/Pokemon/page${n}.htm`) },
  { nom: 'Fnac', lien: /fnac\.com\/[^/]*Pokemon[^/]*\/a\d+/i,
    recherches: ['pokemon coffret booster', 'pokemon display', 'pokemon dresseur elite'].map((q) => `https://www.fnac.com/SearchResult/ResultList.aspx?Search=${encodeURIComponent(q)}`) },
  { nom: 'Cultura', lien: /cultura\.com\/p-[^/]+\.html$/,
    recherches: ['pokemon coffret', 'pokemon booster', 'pokemon display'].map((q) => `https://www.cultura.com/search/results?search_query=${encodeURIComponent(q)}`) },
  { nom: 'Carrefour', lien: /carrefour\.fr\/p\/[^/]*pokemon/,
    recherches: ['pokemon coffret', 'pokemon booster', 'pokemon display'].map((q) => `https://www.carrefour.fr/s?q=${encodeURIComponent(q)}`) },
  { nom: 'Smyths Toys', lien: /smythstoys\.com\/fr\/fr-fr\/.*\/p\/\d+/,
    recherches: ['pokemon coffret', 'pokemon booster', 'pokemon display'].map((q) => `https://www.smythstoys.com/fr/fr-fr/search?text=${encodeURIComponent(q)}`) },
];

// MAGASINS="Fnac,Carrefour" dans .env pour n'en surveiller que certains
const SITES = TOUS.filter((s) => !process.env.MAGASINS || process.env.MAGASINS.split(',').some((m) => s.nom.toLowerCase().includes(m.trim().toLowerCase())));
const lire = (f, d) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : d);
const produits = lire('produits-navigateur.json', []); // [{site, nom, type, url, prixMax}]
const etat = lire('etat-navigateur.json', {}); // url -> déjà alerté (en stock au bon prix)
const sauver = () => {
  writeFileSync('produits-navigateur.json', JSON.stringify(produits, null, 2) + '\n');
  writeFileSync('etat-navigateur.json', JSON.stringify(etat, null, 2) + '\n');
};
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const heure = () => new Date().toLocaleTimeString('fr-FR');

// page de vérification anti-robot ? (texte visible + titre seulement : le HTML contient souvent "recaptcha" pour rien)
const MOTS = /just a moment|un instant|pardon our interruption|captcha|v[ée]rifi(ez|cation)[^.]{0,30}humain|verify you are human|are you a robot|contr[ôo]le de routine|v[ée]rification de s[ée]curit[ée]/i;
// accès refusé sans vérif à faire : rien à cliquer, on réessaie plus tard sans te déranger
const REFUS = /access denied|acc[èe]s refus[ée]|you have been blocked|vous avez [ée]t[ée] bloqu[ée]/i;
const refuse = (page) => page.evaluate(() => document.title + ' ' + (document.body?.innerText ?? '').slice(0, 800)).then((t) => REFUS.test(t) && !/captcha|robot|humain|human/i.test(t)).catch(() => false);
const CADRES = /captcha-delivery|hcaptcha\.com|challenges\.cloudflare|_Incapsula_|perimeterx|px-captcha|arkoselabs/i;
async function bloque(page, statut) {
  const [titre, texte] = await page.evaluate(() => [document.title, (document.body?.innerText ?? '').slice(0, 1500)]).catch(() => ['', '']);
  if (MOTS.test(titre + ' ' + texte)) return true;
  if (page.frames().some((f) => f !== page.mainFrame() && CADRES.test(f.url()))) return true; // vérif dans un cadre (DataDome, Cloudflare...)
  const hote = new URL(page.url()).hostname.replace(/^www\./, '');
  if ((titre === hote || titre === '') && texte.trim().length < 300) return true; // page quasi vide = page de blocage
  return (statut === 403 || statut === 429) && texte.length < 1500;
}

// ouvre une page ; si une vérif apparaît : 20 s pour qu'elle passe seule, sinon Discord + attente de toi
async function ouvrir(s, page, url, produit) {
  const rep = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await pause(2500);
  if (!(await bloque(page, rep?.status()))) return true;
  for (let i = 0; i < 4; i++) { await pause(5000); if (!(await bloque(page))) return true; } // vérif automatique (Cloudflare)
  console.log(`🧩 ${heure()} ${s.nom} : vérification anti-robot, j'attends que tu la fasses`);
  await page.bringToFront().catch(() => {});
  await envoyer({
    content: '🧩 **Vérification anti-robot à faire**',
    embeds: [{
      title: `🧩 ${s.nom} demande une vérification`, url, color: 0xff8800,
      description: `Le bot est en pause sur **${s.nom}** (les autres magasins continuent).\n` +
        `Produit : ${produit ?? 'recherche des produits'}\n\n` +
        `1. [📱 Ouvrir mon PC](${LIEN_PC})\n2. Dans la fenêtre Edge du bot, fais la vérification.\n3. Le bot reprend tout seul.`,
      fields: [{ name: 'Page', value: `[Lien](${url})` }],
      timestamp: new Date().toISOString(),
    }],
  }).catch((e) => console.log('⚠️ Discord :', e.message));
  while (await bloque(page)) await pause(10000); // tu fais la vérif dans cet onglet
  console.log(`✅ ${heure()} ${s.nom} : vérification faite, reprise`);
  await envoyer({ content: `✅ ${s.nom} : vérification faite, surveillance reprise.` }).catch(() => {});
  if (!page.url().startsWith(url.slice(0, 30))) await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await pause(2500);
  return true;
}

// cherche les produits cartes Pokémon dans les pages de recherche du site
async function decouvrir(s, page) {
  for (const r of s.recherches) {
    try {
      await ouvrir(s, page, r);
      const liens = await page.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => [a.href.split(/[?#]/)[0], (a.innerText || a.title || '').trim()]));
      const avant = produits.length;
      for (const [url, texte] of liens) {
        if (!s.lien.test(url) || produits.some((p) => p.url === url)) continue;
        // nom = le plus long morceau de l'adresse (ex. coffret-pokemon-dresseur-d-elite-...), sinon le texte du lien
        const slug = decodeURIComponent(new URL(url).pathname).split('/').filter((x) => !/^(p|a?\d+|w-\d+|fr|fr-fr)$/i.test(x)).sort((a, b) => b.length - a.length)[0] ?? '';
        const nom = (slug.length > 15 ? slug.replace(/\.html?$|^ref-\d+-|-?\d{8,}$/g, '').replace(/[-_]+/g, ' ') : texte.split('\n').sort((a, b) => b.length - a.length)[0]).trim();
        const t = typer(nom);
        if (!t || !/pokemon/.test(normal(nom + url))) continue;
        produits.push({ site: s.nom, nom: nom.slice(0, 120), type: t.type, url, prixMax: t.prixMax });
        console.log(`➕ ${s.nom} : ${nom.slice(0, 80)} (${t.type}, max ${t.prixMax} €)`);
      }
      console.log(`🔎 ${s.nom} : « ${(await page.title()).slice(0, 50)} », ${liens.filter(([u]) => s.lien.test(u)).length} liens produits, ${produits.length - avant} nouveaux`);
    } catch (e) { console.log(`⚠️ ${s.nom} recherche : ${e.message.split('\n')[0]}`); await reparer(s, e); }
    await pause(3000);
  }
  sauver();
}

async function controler(s, page, p) {
  try {
    await ouvrir(s, page, p.url, p.nom);
    const info = lireStock(await page.content());
    if (!info.etat) {
      const vu = await page.evaluate(() => document.body.innerText.slice(0, 4000));
      info.enStock = /ajouter au panier|en stock/i.test(vu) && !/indisponible|rupture|épuisé|non dispo/i.test(vu); // pas de schema.org
      info.etat = info.enStock ? 'InStock' : 'OutOfStock';
    }
    const ok = info.enStock && info.prix != null && info.prix <= p.prixMax;
    console.log(`${ok ? '🟢' : '🔴'} ${s.nom} ${euros(info.prix)} (max ${p.prixMax}) — ${p.nom.slice(0, 70)}`);
    if (ok && !etat[p.url]) await alerter(p, info);
    etat[p.url] = ok; // une seule alerte par retour en stock
  } catch (e) { console.log(`⚠️ ${s.nom} ${p.url} : ${e.message.split('\n')[0]}`); await reparer(s, e); }
}

// onglet planté ou fermé : on en ouvre un neuf
async function reparer(s, e) {
  if (!/crash|closed/i.test(e.message)) return;
  await s.page.close().catch(() => {});
  s.page = await navigateur.newPage();
}

// une boucle par magasin, chacune dans son onglet : un magasin bloqué n'arrête pas les autres
async function boucle(s) {
  const page = new Proxy({}, { get: (_, k) => (typeof s.page[k] === 'function' ? s.page[k].bind(s.page) : s.page[k]) });
  let derniereRecherche = 0;
  for (;;) {
    const debut = Date.now();
    if (debut - derniereRecherche > 60 * 60e3) { await decouvrir(s, page); derniereRecherche = Date.now(); } // nouveautés : 1 fois / heure
    for (const p of produits.filter((x) => x.site === s.nom)) { await controler(s, page, p); await pause(3000); }
    sauver();
    await pause(Math.max(10e3, MINUTES * 60e3 - (Date.now() - debut)));
  }
}

// profil gardé dans .profil-navigateur : cookies et vérifs déjà faites restent d'une fois sur l'autre
const navigateur = await chromium.launchPersistentContext('.profil-navigateur', {
  channel: 'msedge', headless: false, locale: 'fr-FR', viewport: null,
});
// Edge fermé ou planté : on quitte (lancer-navigateur.bat le relance) au lieu de croire à une vérif
navigateur.on('close', () => { console.log('❌ Edge fermé : redémarrage'); process.exit(1); });
console.log(`Surveillance de ${SITES.map((s) => s.nom).join(', ')} toutes les ${MINUTES} min. Laisse la fenêtre Edge ouverte.`);
for (const s of SITES) s.page = await navigateur.newPage();
await navigateur.pages()[0]?.close().catch(() => {}); // onglet vide du départ
await Promise.all(SITES.map((s) => boucle(s)
  .catch((e) => console.log(`❌ ${s.nom} arrêté : ${e.message}`))));
