/**
 * Parcours « support » : un client ouvre un ticket, le retrouve (liste et espace client), échange avec l'admin
 * (réponse signée « Support SEN AURA TECH », ticket EN_COURS), l'admin le clôt (RESOLU) et plus aucune réponse n'est
 * possible ; un autre client ne le voit pas et ne peut ni répondre ni changer le statut ; limites au message exact.
 * Uniquement par les fonctions de l'interface (ticketsApi, clientApi).
 */
const attendre = () => new Promise((r) => setTimeout(r, 1500));

/** Réessaie `lire` (10 fois au plus) jusqu'à ce que `ok(resultat)` soit vrai ; rend le dernier résultat. */
async function patienter(lire, ok) {
  let r;
  for (let i = 0; i < 10; i++) {
    r = await lire();
    if (ok(r)) return r;
    await attendre();
  }
  return r;
}

/** La passerelle limite les connexions à 10 / minute par adresse (commune à tous) : on attend et on réessaie. */
const patient =
  (f) =>
  async (...a) => {
    for (let i = 0; ; i++) {
      try {
        return await f(...a);
      } catch (e) {
        if (i >= 8 || !String(e?.message).includes("Trop de requêtes")) throw e;
        await new Promise((r) => setTimeout(r, 15000));
      }
    }
  };

export default async function (ctx) {
  const { jiti, check, etat } = ctx;
  const login = patient(ctx.login);
  const nouveauCompte = patient(ctx.nouveauCompte);
  const { ticketsApi } = await jiti.import("@/services/api/endpoints/tickets.ts");
  const { clientApi } = await jiti.import("@/services/api/endpoints/client.ts");

  const client = await nouveauCompte("CLIENT", "Recette Client Support");
  const autre = await nouveauCompte("CLIENT", "Recette Client Curieux");
  etat.support = { client, autre };

  // ---- Création et validations (client A) ----
  await login(client);
  const court = await ticketsApi.create({ subject: "R", description: "Recette description assez longue" });
  check(
    court.status === 400 && court.error === "L'objet : 2 caractères minimum.",
    "objet trop court : 400 au message exact",
    `${court.status} ${court.error}`,
  );
  const long = await ticketsApi.create({
    subject: `Recette ${"o".repeat(150)}`,
    description: "Recette description assez longue",
  });
  check(
    long.status === 400 && long.error === "L'objet : 150 caractères maximum.",
    "objet trop long : 400 au message exact",
    `${long.status} ${long.error}`,
  );
  const desc = await ticketsApi.create({ subject: "Recette ticket", description: "Court" });
  check(
    desc.status === 400 && desc.error === "Le message : 10 caractères minimum.",
    "description trop courte : 400 au message exact",
    `${desc.status} ${desc.error}`,
  );
  const descLongue = await ticketsApi.create({ subject: "Recette ticket", description: "x".repeat(3001) });
  check(
    descLongue.status === 400 && descLongue.error === "Le message : 3000 caractères maximum.",
    "description de 3001 caractères : 400 au message exact",
    `${descLongue.status} ${descLongue.error}`,
  );
  const prio = await ticketsApi.create({
    subject: "Recette ticket",
    description: "Recette description assez longue",
    priority: "Critique",
  });
  check(
    prio.status === 400 && prio.error === "La priorité n'est pas valide.",
    "priorité hors liste : 400 au message exact",
    `${prio.status} ${prio.error}`,
  );
  const cat = await ticketsApi.create({
    subject: "Recette ticket",
    description: "Recette description assez longue",
    category: "c".repeat(61),
  });
  check(
    cat.status === 400 && cat.error === "La catégorie : 60 caractères maximum.",
    "catégorie de 61 caractères : 400 au message exact",
    `${cat.status} ${cat.error}`,
  );

  const cree = await ticketsApi.create({
    subject: "Recette ticket de support",
    description: "Recette : ma commande n'arrive pas, pouvez-vous vérifier ?",
    category: "MARKETPLACE",
    priority: "Haute",
  });
  const t = cree.data?.ticket;
  check(
    cree.status === 201 && /^TCK-\d{4}-\d{4}$/.test(t?.id ?? ""),
    "ticket créé (201, numéro TCK-AAAA-NNNN)",
    `${cree.status} ${cree.error} ${t?.id}`,
  );
  check(
    t?.status === "OUVERT" && t?.priority === "Haute" && t?.pole === "MARKETPLACE",
    "ticket OUVERT, priorité Haute, pôle déduit de la catégorie",
    JSON.stringify({ s: t?.status, p: t?.priority, pole: t?.pole }),
  );
  check(
    t?.userId === client.id && t?.messages?.length === 1 && t.messages[0].text.startsWith("Recette : ma commande"),
    "ticket au nom du client, premier message = description",
    JSON.stringify({ u: t?.userId, m: t?.messages }),
  );
  if (!t?.id) return;
  etat.support.ticketId = t.id;

  const deux = await ticketsApi.reply(t.id, " x ");
  check(
    deux.status === 400 && deux.error === "Le message : 2 caractères minimum.",
    "réponse d'un caractère : 400 au message exact",
    `${deux.status} ${deux.error}`,
  );
  const html = await ticketsApi.reply(t.id, "<script>alert(1)</script> Recette");
  check(html.status === 400, "réponse avec HTML refusée (400)", `${html.status} ${html.error}`);
  const inconnu = await ticketsApi.reply("TCK-2000-9999", "Recette message");
  check(
    inconnu.status === 404 && inconnu.error === "Ticket introuvable.",
    "réponse à un ticket inconnu : 404 « Ticket introuvable. »",
    `${inconnu.status} ${inconnu.error}`,
  );

  const mesListe = await patienter(
    () => ticketsApi.list(),
    (r) => r.data?.tickets?.some((x) => x.id === t.id),
  );
  check(
    mesListe.ok && mesListe.data.tickets.some((x) => x.id === t.id),
    "le client retrouve son ticket (liste support)",
    `${mesListe.status} ${mesListe.error}`,
  );
  check(
    mesListe.ok &&
      mesListe.data.tickets.every((x) => x.userId === client.id) &&
      mesListe.data.count === mesListe.data.tickets.length,
    "liste du client : seulement ses tickets, count cohérent",
  );
  const espace = await patienter(
    () => clientApi.tickets(),
    (r) => r.data?.tickets?.some((x) => x.id === t.id),
  );
  check(
    espace.ok && espace.data.tickets.some((x) => x.id === t.id),
    "le client retrouve son ticket (espace client)",
    `${espace.status} ${espace.error}`,
  );

  const stat = await ticketsApi.setStatus(t.id, "RESOLU");
  check(
    stat.status === 403 && stat.error === "Accès réservé à ce type de compte.",
    "le client ne change pas le statut (403 au message exact)",
    `${stat.status} ${stat.error}`,
  );

  // ---- Un autre client ----
  await login(autre);
  const sienne = await ticketsApi.list();
  check(
    sienne.ok && !sienne.data.tickets.some((x) => x.id === t.id),
    "un autre client ne voit pas le ticket",
    `${sienne.status} ${sienne.error}`,
  );
  const espaceAutre = await clientApi.tickets();
  check(
    espaceAutre.ok && !espaceAutre.data.tickets.some((x) => x.id === t.id),
    "… ni dans son espace client",
    espaceAutre.error,
  );
  const intrus = await ticketsApi.reply(t.id, "Recette : je m'invite");
  check(
    intrus.status === 403 && intrus.error === "Ce ticket ne vous appartient pas.",
    "un autre client ne répond pas (403 au message exact)",
    `${intrus.status} ${intrus.error}`,
  );

  // ---- L'admin répond ----
  await login("ADMIN");
  const tous = await patienter(
    () => ticketsApi.list(),
    (r) => r.data?.tickets?.some((x) => x.id === t.id),
  );
  check(
    tous.ok && tous.data.tickets.some((x) => x.id === t.id),
    "l'admin voit le ticket dans la liste de tous",
    `${tous.status} ${tous.error}`,
  );
  const rep = await ticketsApi.reply(t.id, "Recette : bonjour, nous vérifions votre commande.");
  const apresRep = rep.data?.ticket;
  check(
    rep.ok && apresRep?.status === "EN_COURS",
    "réponse de l'admin : ticket EN_COURS",
    `${rep.status} ${rep.error} ${apresRep?.status}`,
  );
  const dernier = apresRep?.messages?.at(-1);
  check(
    dernier?.sender === "Support SEN AURA TECH" && dernier?.text.startsWith("Recette : bonjour"),
    "réponse signée « Support SEN AURA TECH » en fin de fil",
    JSON.stringify(dernier),
  );
  const mauvaisStatut = await ticketsApi.setStatus(t.id, "FERME");
  check(
    mauvaisStatut.status === 400 && mauvaisStatut.error === "Le statut n'est pas valide.",
    "statut hors liste : 400 au message exact",
    `${mauvaisStatut.status} ${mauvaisStatut.error}`,
  );
  const statInconnu = await ticketsApi.setStatus("TCK-2000-9999", "RESOLU");
  check(
    statInconnu.status === 404 && statInconnu.error === "Ticket introuvable.",
    "statut d'un ticket inconnu : 404",
    `${statInconnu.status} ${statInconnu.error}`,
  );

  // ---- Le client lit la réponse et répond ----
  await login(client);
  const relu = await patienter(
    () => clientApi.tickets(),
    (r) => r.data?.tickets?.find((x) => x.id === t.id)?.messages?.length >= 2,
  );
  const vu = relu.data?.tickets?.find((x) => x.id === t.id);
  check(
    vu?.status === "EN_COURS" && vu?.messages?.some((m) => m.sender === "Support SEN AURA TECH"),
    "le client voit la réponse du support (EN_COURS)",
    JSON.stringify({ s: vu?.status, n: vu?.messages?.length }),
  );
  const merci = await ticketsApi.reply(t.id, "Recette : merci, j'attends votre retour.");
  check(
    merci.ok &&
      merci.data?.ticket?.messages?.length === 3 &&
      merci.data.ticket.messages.at(-1).sender === "Recette Client Support",
    "le client répond (signé de son nom)",
    `${merci.status} ${merci.error} ${merci.data?.ticket?.messages?.at(-1)?.sender}`,
  );
  const tropLong = await ticketsApi.reply(t.id, "y".repeat(3001));
  check(
    tropLong.status === 400 && tropLong.error === "Le message : 3000 caractères maximum.",
    "réponse de 3001 caractères : 400 au message exact",
    `${tropLong.status} ${tropLong.error}`,
  );

  // ---- Clôture ----
  await login("ADMIN");
  const clos = await ticketsApi.setStatus(t.id, "RESOLU");
  check(
    clos.ok && clos.data?.ticket?.status === "RESOLU",
    "l'admin clôt le ticket (RESOLU)",
    `${clos.status} ${clos.error}`,
  );
  const encore = await ticketsApi.setStatus(t.id, "RESOLU");
  check(
    encore.ok && encore.data?.ticket?.status === "RESOLU",
    "même statut redemandé : 200, inchangé",
    `${encore.status} ${encore.error}`,
  );
  await login(client);
  const fini = await ticketsApi.reply(t.id, "Recette : une dernière chose");
  check(
    fini.status === 409 && fini.error === "Ce ticket est résolu. Ouvrez une nouvelle demande si besoin.",
    "réponse sur ticket résolu : 409 au message exact",
    `${fini.status} ${fini.error}`,
  );
  const final = await patienter(
    () => clientApi.tickets(),
    (r) => r.data?.tickets?.find((x) => x.id === t.id)?.status === "RESOLU",
  );
  check(
    final.data?.tickets?.find((x) => x.id === t.id)?.status === "RESOLU",
    "le client voit son ticket résolu",
    final.error,
  );
  const stats = await clientApi.stats();
  check(
    stats.ok && stats.data?.stats?.openTickets === 0,
    "statistiques du client : 0 ticket ouvert",
    `${stats.status} ${stats.error} ${JSON.stringify(stats.data)}`,
  );
}
