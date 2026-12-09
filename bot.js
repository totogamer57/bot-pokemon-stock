import { Client, GatewayIntentBits, SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, OAuth2Scopes } from 'discord.js';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { verifier } from './stock.js';

const { DISCORD_TOKEN, SALON_ID, ROLE_ID } = process.env;
const MINUTES = Number(process.env.INTERVALLE_MINUTES) || 5;
if (!DISCORD_TOKEN || !SALON_ID) {
  console.error('Il manque DISCORD_TOKEN ou SALON_ID dans le fichier .env (voir README).');
  process.exit(1);
}

const FICHIER = './produits.json';
let produits = existsSync(FICHIER) ? JSON.parse(readFileSync(FICHIER, 'utf8')) : [];
const sauver = () => writeFileSync(FICHIER, JSON.stringify(produits, null, 2));
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const euros = (p) => (p == null ? '?' : `${p.toFixed(2).replace('.', ',')} €`);
const site = (url) => new URL(url).hostname.replace(/^www\./, '');

const commandes = [
  new SlashCommandBuilder().setName('ajouter').setDescription('Surveiller un produit')
    .addStringOption((o) => o.setName('lien').setDescription('Lien de la page du produit').setRequired(true))
    .addNumberOption((o) => o.setName('prix_max').setDescription('Alerte seulement si le prix est ≤ (prix public)')),
  new SlashCommandBuilder().setName('retirer').setDescription('Ne plus surveiller un produit')
    .addIntegerOption((o) => o.setName('numero').setDescription('Numéro donné par /liste').setRequired(true)),
  new SlashCommandBuilder().setName('liste').setDescription('Produits surveillés'),
  new SlashCommandBuilder().setName('verifier').setDescription('Vérifier tous les produits maintenant'),
].map((c) => c.setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild).toJSON());

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

async function tourDeVerif() {
  for (const p of produits) {
    try {
      const info = await verifier(p.url);
      const bonPrix = !p.prixMax || (info.prix != null && info.prix <= p.prixMax);
      const alerte = info.enStock && bonPrix && !p.alerte;
      Object.assign(p, { nom: p.nom ?? info.nom, etat: info.etat, prix: info.prix, erreur: null, alerte: info.enStock && bonPrix });
      if (alerte) {
        const salon = await client.channels.fetch(SALON_ID);
        await salon.send({
          content: ROLE_ID ? `<@&${ROLE_ID}>` : undefined,
          embeds: [new EmbedBuilder().setColor(0xffcb05).setTitle(`🟢 EN STOCK : ${p.nom ?? 'produit'}`).setURL(p.url)
            .addFields({ name: 'Magasin', value: site(p.url), inline: true }, { name: 'Prix', value: euros(info.prix), inline: true },
              { name: 'État', value: info.etat === 'PreOrder' ? 'Précommande' : 'Disponible', inline: true })
            .setImage(info.image).setTimestamp()],
        });
      }
    } catch (e) {
      p.erreur = e.message;
    }
    await pause(3000); // on ne mitraille pas les sites
  }
  sauver();
}

client.on('interactionCreate', async (i) => {
  if (!i.isChatInputCommand()) return;
  if (i.commandName === 'ajouter') {
    const url = i.options.getString('lien').trim();
    if (!/^https?:\/\//.test(url)) return i.reply({ content: 'Ce n’est pas un lien valide.', ephemeral: true });
    await i.deferReply();
    try {
      const info = await verifier(url);
      produits.push({ url, prixMax: i.options.getNumber('prix_max'), nom: info.nom, etat: info.etat, prix: info.prix, alerte: false });
      sauver();
      await i.editReply(`✅ Ajouté : **${info.nom}** (${site(url)}) — actuellement ${info.enStock ? 'en stock' : 'pas en stock'}, ${euros(info.prix)}.`);
    } catch (e) {
      await i.editReply(`❌ Impossible de lire ce produit : ${e.message}`);
    }
  } else if (i.commandName === 'retirer') {
    const n = i.options.getInteger('numero');
    if (n < 1 || n > produits.length) return i.reply({ content: 'Numéro inconnu, regarde /liste.', ephemeral: true });
    const [p] = produits.splice(n - 1, 1);
    sauver();
    await i.reply(`🗑️ Retiré : ${p.nom ?? p.url}`);
  } else if (i.commandName === 'liste') {
    const lignes = produits.map((p, k) => `**${k + 1}.** [${p.nom ?? 'produit'}](${p.url}) — ${site(p.url)} — ${p.erreur ? '⚠️ ' + p.erreur : `${p.etat ?? '?'}, ${euros(p.prix)}`}${p.prixMax ? ` (max ${euros(p.prixMax)})` : ''}`);
    await i.reply({ content: lignes.join('\n').slice(0, 1990) || 'Aucun produit. Ajoute-en avec /ajouter.', flags: 4 }); // 4 = pas d'aperçu des liens
  } else if (i.commandName === 'verifier') {
    await i.deferReply();
    await tourDeVerif();
    await i.editReply(`Vérification faite (${produits.length} produits). Tape /liste pour voir.`);
  }
});

client.once('clientReady', async () => {
  for (const g of client.guilds.cache.values()) await g.commands.set(commandes);
  client.on('guildCreate', (g) => g.commands.set(commandes));
  console.log(`Bot connecté : ${client.user.tag}`);
  console.log('Lien pour l’inviter sur ton serveur :\n' + client.generateInvite({
    scopes: [OAuth2Scopes.Bot, OAuth2Scopes.ApplicationsCommands],
    permissions: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks, PermissionFlagsBits.MentionEveryone],
  }));
  const boucle = async () => { await tourDeVerif(); setTimeout(boucle, MINUTES * 60_000); };
  boucle();
});

client.login(DISCORD_TOKEN).catch((e) => {
  console.error(e.code === 'TokenInvalid' ? 'Token refusé : recopie-le depuis le portail Discord (Bot → Reset Token) dans .env.' : e);
  process.exit(1);
});
