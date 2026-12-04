/**
 * Support : limites d'un ticket (api/contracts/v1/support.yaml, tickets.reply) et suppression d'un compte =
 * anonymisation (identite.yaml, admin.users.delete) avec ses effets sur le support.
 *  - 100 messages au plus par ticket → 422 ; ticket anonymisé (demandeur supprimé) → 409 ;
 *  - compte supprimé : « Compte supprimé », sans téléphone ni e-mail, plus de connexion ni de modification.
 */
const T = "/api/tickets";
const FULL = "Ce ticket a atteint 100 messages. Ouvrez une nouvelle demande si besoin.";
const ANON = "Ce ticket est clos : son demandeur a supprimé son compte.";

export default async function ({ call, login, check, jiti }) {
  console.log("Support : ticket plein, compte supprimé");
  const { db } = await jiti.import("@/services/api/transport/mock/db.ts");
  // Autre appareil : pot à cookies du faux serveur gardé puis remis.
  const { exportCookieJar, importCookieJar } = await jiti.import("@/services/api/transport/mock/cookie-jar.ts");

  // Ticket plein : 100 messages au plus (le 101e est refusé, pour le client comme pour le support).
  await login("771000001", "4826");
  const created = await call("POST", T, {
    subject: "Facture de ma commande",
    description: "Bonjour, je n'arrive pas à télécharger ma facture.",
    category: "Commande",
  });
  const id = created.data?.ticket?.id;
  check(created.status === 201 && !!id, "ticket ouvert par le client", created.error);
  const first = await call("POST", `${T}/${id}/messages`, { text: "Je précise : depuis mon téléphone." });
  check(first.ok && first.data.ticket.messages.length === 2, "réponse du client acceptée", first.error);
  const ticket = db().tickets.find((t) => t.id === id);
  while (ticket.messages.length < 100)
    ticket.messages.push({ sender: "Awa Ndiaye", text: "Relance.", timestamp: new Date().toISOString() });
  const full = await call("POST", `${T}/${id}/messages`, { text: "Encore un message." });
  check(full.status === 422 && full.error === FULL, "101e message refusé (422)", `${full.status} ${full.error}`);
  check(ticket.messages.length === 100, "le ticket garde 100 messages");
  await login("771000009", "9999");
  const fullAdmin = await call("POST", `${T}/${id}/messages`, { text: "Réponse du support." });
  check(fullAdmin.status === 422 && fullAdmin.error === FULL, "ticket plein : refusé aussi au support (422)");

  // Cloisonnement : le ticket d'un autre compte reste inaccessible.
  await login("771000002", "2222");
  const other = await call("POST", `${T}/${id}/messages`, { text: "Message d'un autre compte." });
  check(other.status === 403 && other.error === "Ce ticket ne vous appartient pas.", "ticket d'un autre compte (403)");

  // Compte supprimé = anonymisé.
  await login("771000009", "9999");
  const acc = await call("POST", "/api/admin/users", {
    fullName: "Binta Sarr",
    phone: "771239876",
    role: "CLIENT",
    email: "binta.sarr@exemple.sn",
  });
  const userId = acc.data?.user?.id;
  check(acc.status === 201 && !!userId, "compte de test créé", acc.error);
  await login("771239876", acc.data?.initialPin);
  const own = await call("POST", T, { subject: "Question livraison", description: "Livrez-vous à Ziguinchor ?" });
  const ownId = own.data?.ticket?.id;
  const oldDevice = exportCookieJar();
  await login("771000009", "9999");
  const del = await call("DELETE", `/api/admin/users/${userId}`);
  check(del.ok, "suppression du compte", del.error);

  const users = (await call("GET", "/api/db/users")).data?.users ?? [];
  const gone = users.find((u) => u.id === userId);
  check(
    gone?.fullName === "Compte supprimé" && !gone.phone && !gone.email && !!gone.anonymizedAt,
    "le compte reste, anonymisé : « Compte supprimé », sans téléphone ni e-mail",
    JSON.stringify(gone),
  );
  check(
    users.some((u) => u.id === "usr-demo-compte-supprime" && u.anonymizedAt),
    "données de démo : un compte supprimé",
  );
  const edit = await call("PUT", `/api/admin/users/${userId}`, { fullName: "Binta Sarr" });
  check(edit.status === 404, "compte anonymisé : plus modifiable (404)", `${edit.status}`);
  const relog = await call("POST", "/api/auth/verify-pin", { phone: "771239876", pin: acc.data?.initialPin });
  check(!relog.ok, "compte anonymisé : plus de connexion");
  importCookieJar(oldDevice);
  check((await call("GET", T)).status === 401, "ancienne session du compte supprimé refusée (401)");
  check((await call("GET", "/api/auth/session")).status === 401, "compte supprimé : aucune session active (401)");

  await login("771000009", "9999");
  const all = (await call("GET", T)).data?.tickets ?? [];
  const anon = all.find((t) => t.id === ownId);
  check(
    anon?.anonymizedAt &&
      anon.userName === "Compte supprimé" &&
      !anon.userPhone &&
      anon.status === "RESOLU" &&
      anon.messages.every((m) => m.sender !== "Binta Sarr"),
    "ses tickets sont anonymisés et clos (texte conservé)",
    JSON.stringify(anon),
  );
  const reply = await call("POST", `${T}/${ownId}/messages`, { text: "Bonjour, oui nous livrons." });
  check(
    reply.status === 409 && reply.error === ANON,
    "réponse sur un ticket anonymisé refusée (409)",
    `${reply.status} ${reply.error}`,
  );
  const reopen = await call("PUT", `${T}/${ownId}/status`, { status: "OUVERT" });
  check(reopen.status === 409 && reopen.error === ANON, "statut d'un ticket anonymisé figé (409)");
  check(
    all.some((t) => t.id === "TCK-000" && t.anonymizedAt),
    "données de démo : un ticket anonymisé",
  );
}
