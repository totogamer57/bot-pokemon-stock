# Bot Discord – Stocks Pokémon

GitHub vérifie tes produits **toutes les 5 minutes, même PC éteint, gratuitement**, et poste une alerte dans ton salon Discord quand un produit revient en stock **à ton prix max** (prix public, pour éviter les revendeurs).

Dépôt en ligne : https://github.com/totogamer57/bot-pokemon-stock

## Ajouter / retirer un produit
1. Sur GitHub, ouvre `produits.json` → clique le crayon ✏️ (Edit).
2. Ajoute une ligne comme celle-ci (attention aux virgules entre les lignes) :
   ```json
   { "nom": "ETB Évolutions Prismatiques (Leclerc)", "url": "https://www.e.leclerc/fp/...", "prixMax": 59.99 },
   ```
3. **Commit changes**. C'est pris en compte au prochain passage.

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
| E.Leclerc, Auchan, La Grande Récré, JouéClub | King Jouet, Fnac, Cultura, Carrefour (erreur 403) |

Sur Auchan/Leclerc, des vendeurs tiers vendent plus cher : mets toujours un `prixMax`.

## À savoir
- GitHub peut avoir quelques minutes de retard sur les 5 min.
- Si le dépôt n'a aucune activité pendant 60 jours, GitHub met la vérification en pause : un commit (ou un bouton « Enable ») la relance.
- Le dépôt est public (gratuit et sans limite) : on y voit ta liste de produits, pas ton webhook.

## Version sur ton PC (optionnel)
`bot.js` = vrai bot Discord avec commandes `/ajouter`, `/liste`… mais il ne marche que PC allumé (`npm start`, token dans `.env`). Test sans Discord : `npm test`.
