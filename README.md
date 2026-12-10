# Bot Discord – Stocks Pokémon

GitHub vérifie tes produits **toutes les 5 minutes, même PC éteint, gratuitement**, et poste une alerte dans ton salon Discord quand un produit revient en stock **à ton prix max** (prix public, pour éviter les revendeurs).

Dépôt en ligne : https://github.com/totogamer57/bot-pokemon-stock

## Quels produits ?
Toutes les cartes Pokémon en français : ETB, displays, demi-displays, UPC, Super Premium, coffrets premium, bundles, mini tins, Pokébox, tripacks, duopacks, coffrets pin's, portfolios + boosters, boosters.
**Toutes les 5 min**, le bot cherche aussi les nouveaux produits chez Auchan et Leclerc et les ajoute tout seul à `produits.json` avec un prix max = prix public du type (ETB 60 €, display 220 €, UPC 140 €, bundle 37 €, mini tin 13 €, tripack 21 €, duopack 15 €, booster 6,50 €…).
Alerte = produit qui **revient en stock** au prix max ou moins (une seule alerte par retour), avec photo, prix, type et lien.

## Changer un prix max / retirer un produit
Sur GitHub, ouvre `produits.json` → crayon ✏️ → modifie `prixMax` ou supprime le bloc du produit → **Commit changes**.
Un produit retiré à la main peut revenir tout seul : pour le bannir, ajoute son lien dans `vus.json`.

## Brancher Discord (une seule fois)
1. Discord → ton serveur → clic droit sur le salon des alertes → **Modifier le salon → Intégrations → Webhooks → Nouveau webhook** → **Copier l'URL du webhook**.
2. GitHub → ton dépôt → **Settings → Secrets and variables → Actions → New repository secret**
   - Name : `DISCORD_WEBHOOK`
   - Secret : colle l'URL → **Add secret**.
   Ce lien est secret : ne le colle nulle part ailleurs.
3. (Facultatif) Mentionner un rôle : onglet **Variables** → `ROLE_ID` = identifiant du rôle.

## Voir si ça marche
Onglet **Actions** du dépôt → *Verif stock Pokemon* → dernier passage → étape `node verif.js` :
🟢 = dispo au bon prix (alerte envoyée une seule fois), 🔴 = pas dispo ou trop cher, ⚠️ = site illisible.
Bouton **Run workflow** = vérifier tout de suite.

## Magasins
| Marche | Bloque les robots |
|---|---|
| E.Leclerc, Auchan, JouéClub (quelques coffrets) — sur GitHub, PC éteint | King Jouet, Fnac, Cultura, Carrefour, Smyths Toys — seulement avec la version navigateur, PC allumé (voir plus bas) |

La Grande Récré ne vend pas de cartes Pokémon en ligne.

Sur Auchan/Leclerc, des vendeurs tiers vendent plus cher : mets toujours un `prixMax`.

## À savoir
- GitHub saute souvent les passages programmés (parfois 1 seul en plusieurs heures). Pour un vrai passage toutes les 5 min, gratuit :
  1. github.com/settings/personal-access-tokens/new → nom `cron`, *Only select repositories* → `bot-pokemon-stock`, Permissions → **Actions : Read and write** → Generate → copie la clé.
  2. cron-job.org (compte gratuit) → Create cronjob → URL `https://api.github.com/repos/totogamer57/bot-pokemon-stock/actions/workflows/stock.yml/dispatches`, toutes les 5 min ; Advanced : méthode **POST**, headers `Authorization: Bearer <ta clé>` et `Accept: application/vnd.github+json`, body `{"ref":"main"}` → Save → Test run = **204** si OK.
- Si le dépôt n'a aucune activité pendant 60 jours, GitHub met la vérification en pause : un commit (ou un bouton « Enable ») la relance.
- Le dépôt est public (gratuit et sans limite) : on y voit ta liste de produits, pas ton webhook.

## Version sur ton PC (optionnel)
`bot.js` = vrai bot Discord avec commandes `/ajouter`, `/liste`… mais il ne marche que PC allumé (`npm start`, token dans `.env`). Test sans Discord : `npm test`.

## Version navigateur (King Jouet, Fnac, Cultura, Carrefour, Smyths Toys) — PC allumé
Ces sites bloquent les serveurs : le bot les lit dans une vraie fenêtre **Edge** sur ton PC.
1. Dans `.env`, mets la ligne `DISCORD_WEBHOOK=` + le lien de ton webhook (le même que sur GitHub).
2. Double-clic sur **lancer-navigateur.bat** (laisse la fenêtre noire et la fenêtre Edge ouvertes).
   Pour qu'il démarre avec Windows : Win+R → `shell:startup` → mets-y un raccourci vers ce fichier.
3. Toutes les 5 min il vérifie les produits, et cherche les nouveautés 1 fois par heure (`produits-navigateur.json`).

**Vérification anti-robot (« je ne suis pas un robot »)** : le bot ne la contourne jamais.
Il t'envoie 🧩 sur Discord (magasin, produit, lien), garde l'onglet ouvert et attend ; les autres magasins continuent.
Tu fais la vérif dans la fenêtre Edge du bot → il reprend tout seul et envoie ✅. 1 seul message par blocage.
Les cookies restent dans `.profil-navigateur` : une vérif faite tient en général plusieurs heures.

**Depuis ton iPhone** : installe **Chrome Remote Desktop** (App Store) et active l'accès à distance du PC sur remotedesktop.google.com/access (compte Google + code PIN, ne le donne à personne). Le bouton « 📱 Ouvrir mon PC » de la notif ouvre l'écran du PC sur ton tel.
PC éteint = pas de surveillance de ces 5 sites (les serveurs en ligne sont bloqués d'office).

Ne surveiller que certains magasins : `MAGASINS=Fnac,Carrefour` dans `.env`.
