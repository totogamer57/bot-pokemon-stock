// Type de produit + prix public max (partagé par construire-liste.js et navigateur.js)
// [mots dans le nom du produit, type, prix public max en €] : le 1er qui correspond gagne
const TYPES = [
  [/\(display\)|\(sleeve\)/, 'Booster', 6.5], // booster vendu à l'unité "issu d'un display"
  [/demi.?display/, 'Demi-display', 110],
  [/\bdisplay\b/, 'Display 36 boosters', 220],
  [/ultra.?prem/, 'Coffret Ultra Premium (UPC)', 140],
  [/super.?premium/, 'Coffret Super Premium', 100],
  [/dresseur (d.?)?elite|elite trainer|\betb\b|entrainement elite/, 'Coffret Dresseur d\'Élite (ETB)', 60],
  [/bundle|6 boosters/, 'Bundle 6 boosters', 37],
  [/mini.?tin/, 'Mini tin', 13],
  [/mini.?pokebox/, 'Mini Pokébox', 15],
  [/\btin\b|pokebox/, 'Tin / Pokébox', 26],
  [/premium|8 boosters/, 'Coffret Premium', 60],
  [/\bpins?\b|deluxe/, 'Coffret Pin\'s / Deluxe', 35],
  [/portfolio/, 'Portfolio + boosters', 30],
  [/tripack|3 boosters/, 'Tripack', 21],
  [/duopack|2 boosters|checklane/, 'Duopack', 15],
  [/coffret/, 'Coffret', 35],
  [/booster/, 'Booster', 6.5],
];
// pas des cartes Pokémon françaises vendues en magasin
export const EXCLURE = /japon|\bjap\b|chinois|core|espagnol|cahier|classeur|range|rangement|trivia|guess|expert|societe|figur|construx|squish|toni|manga|livre|switch|cherche|ultra pro|tapis|pop premium|marvel|verre|mug|spinner|mega pokemon|construire|pitch black|inferno|scorching|crimson|nullifying|battle partners|brave|stellar|dark crystal|gem pack|snow hazard|ninja|\bsv\d|herbst|\bm\d\b|chaos rising|ultimate gift|booster box|\bdeck\b|\bkit\b|lego|peluche|puzzle|lunchbox|bouteille|gouter/;

export const normal = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[-_/]+/g, ' ');
export function typer(nom) {
  const n = normal(nom);
  if (EXCLURE.test(n) || !/booster|coffret|display|tin|pokebox|bundle|elite|etb|duopack|tripack/.test(n)) return null;
  const t = TYPES.find(([re]) => re.test(n));
  return t ? { type: t[1], prixMax: t[2] } : null;
}
