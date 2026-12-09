// npm test : vérifie la lecture du stock, sans Discord.
import assert from 'node:assert';
import { lireStock, verifier } from './stock.js';

// 1) Hors ligne : les formats vus sur les sites
assert.deepEqual(lireStock('{"offers":{"price":44.16,"availability":"https://schema.org/InStock"}}').enStock, true);
assert.equal(lireStock('{"price":39.99,"availability":"https:\\/\\/schema.org\\/OutOfStock"}').enStock, false);
assert.equal(lireStock('<link itemprop="availability" href="https://schema.org/PreOrder"><meta itemprop="price" content="54,99">').prix, 54.99);
assert.equal(lireStock('<html>rien</html>').etat, null);
assert.equal(lireStock('{"image":["https:\\/\\/x.fr\\/a.jpeg"]}').image, 'https://x.fr/a.jpeg');
assert.equal(lireStock('<meta property="og:image" content="https://c.fr/i?w=1&amp;h=2">').image, 'https://c.fr/i?w=1&h=2');
console.log('Tests hors ligne : OK');

// 2) En ligne : vrais produits (ou ceux passés en argument)
const urls = process.argv.slice(2).length ? process.argv.slice(2) : [
  'https://www.e.leclerc/fp/legendes-pokemon-z-a-switch-0045496512996',
  'https://www.lagranderecre.fr/jeux-educatifs/pokemon-dresseur-guess-ultimate.html',
  'https://www.joueclub.fr/jouets-educatifs/pokemon-dresseur-guess-ultimate-3760145064783.html',
  'https://www.auchan.fr/pokemon-pack-de-6-boosters-collection-151/pr-C1770907',
];
for (const u of urls) {
  try {
    const i = await verifier(u);
    console.log(`${i.enStock ? '🟢' : '🔴'} ${i.etat} ${i.prix ?? '?'} € — ${i.nom}`);
  } catch (e) {
    console.log(`⚠️ ${u} : ${e.message}`);
  }
}
