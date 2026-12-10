// Test unique : Playwright (Chromium headless) peut-il lire ces sites depuis GitHub ? Aucun contournement.
// Lancé toutes les 5 min par GitHub. Écrit test-sites.log (seulement si ça change) et prévient Discord quand un site s'ouvre ou se ferme.
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { envoyer } from './alerte.js';
import { chromium } from 'playwright-core';

const SITES = {
  'King Jouet': 'https://www.king-jouet.com/jeux-jouets/Pokemon/page1.htm',
  Fnac: 'https://www.fnac.com/SearchResult/ResultList.aspx?Search=pokemon+coffret',
  Cultura: 'https://www.cultura.com/search/results?search_query=pokemon%20coffret',
  'Smyths Toys': 'https://www.smythstoys.com/fr/fr-fr/search?text=pokemon%20coffret',
};
const navigateur = await chromium.launch();
const lignes = [];
for (const [nom, url] of Object.entries(SITES)) {
  const page = await navigateur.newPage({ locale: 'fr-FR' });
  try {
    const rep = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.waitForTimeout(8000); // laisse une vérif automatique se finir
    const titre = await page.title();
    const texte = await page.evaluate(() => document.body?.innerText ?? '');
    const liens = await page.evaluate(() => [...document.querySelectorAll('a[href]')].filter((a) => /pokemon/i.test(a.href)).length);
    const ok = liens > 5 && !/captcha|robot|humain|human|access denied|acc[èe]s refus|interruption|just a moment|un instant/i.test(titre + texte.slice(0, 1000));
    lignes.push(`${ok ? 'OK    ' : 'BLOQUE'} ${nom} : HTTP ${rep?.status()}, titre « ${titre.slice(0, 60)} », ${liens} liens Pokémon`);
  } catch (e) {
    lignes.push(`ERREUR ${nom} : ${e.message.split('\n')[0]}`);
  }
  await page.close();
}
await navigateur.close();
console.log(lignes.join('\n'));
// on ne compare que OK/BLOQUE par site (pas les détails), pour n'écrire et n'alerter que s'il y a du nouveau
const resume = (t) => Object.fromEntries(t.split('\n').map((l) => l.match(/^(OK|BLOQUE|ERREUR)\s+(.+?) :/)).filter(Boolean).map((m) => [m[2], m[1] === 'OK']));
const avant = resume(existsSync('test-sites.log') ? readFileSync('test-sites.log', 'utf8') : '');
const maintenant = resume(lignes.join('\n'));
const changes = Object.keys(maintenant).filter((n) => avant[n] !== undefined && avant[n] !== maintenant[n]);
for (const n of changes) await envoyer({ content: maintenant[n] ? `🔓 **${n}** est de nouveau lisible par le bot depuis GitHub !` : `🔒 ${n} bloque de nouveau le bot.` });
if (JSON.stringify(avant) !== JSON.stringify(maintenant)) writeFileSync('test-sites.log', `Dernier changement : ${new Date().toISOString()}\n` + lignes.join('\n') + '\n');
