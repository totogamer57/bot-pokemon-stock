// Test unique : Playwright (Chromium headless) peut-il lire ces sites depuis GitHub ? Aucun contournement.
// Écrit le résultat dans test-sites.log.
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const SITES = {
  'King Jouet': 'https://www.king-jouet.com/jeux-jouets/Pokemon/page1.htm',
  Fnac: 'https://www.fnac.com/SearchResult/ResultList.aspx?Search=pokemon+coffret',
  Cultura: 'https://www.cultura.com/search/results?search_query=pokemon%20coffret',
  'Smyths Toys': 'https://www.smythstoys.com/fr/fr-fr/search?text=pokemon%20coffret',
};
const navigateur = await chromium.launch();
const lignes = [`Test du ${new Date().toISOString()}`];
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
writeFileSync('test-sites.log', lignes.join('\n') + '\n');
