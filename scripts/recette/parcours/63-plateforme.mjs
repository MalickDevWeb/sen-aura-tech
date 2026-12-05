/**
 * Parcours « plateforme » : réglages de sécurité et adresses surveillées en LECTURE seule (jamais modifiés), espaces
 * à parcourir, journal d'audit qui contient les actions des parcours précédents (comptes, équipe, « Voir comme »,
 * statut, PIN), filtres du journal (action, auteur) et leurs refus ; un client est refusé partout (403).
 * Uniquement par les fonctions de l'interface (adminApi).
 */
const attendre = () => new Promise((r) => setTimeout(r, 1500));
async function patienter(lire, ok) {
  let r;
  for (let i = 0; i < 10; i++) {
    r = await lire();
    if (ok(r)) return r;
    await attendre();
  }
  return r;
}
const REFUS = "Accès réservé à ce type de compte.";

export default async function ({ jiti, login, nouveauCompte, check, comptes, etat }) {
  const { adminApi } = await jiti.import("@/services/api/endpoints/admin.ts");
  const client = await nouveauCompte("CLIENT", "Recette Client Plateforme"); // laisse la session ADMIN

  // ---- Sécurité : lecture seule ----
  const reglages = await adminApi.getSecuritySettings();
  const s = reglages.data?.settings;
  check(
    reglages.ok &&
      Number.isInteger(s?.maxAttempts) &&
      s.maxAttempts >= 1 &&
      s.maxAttempts <= 20 &&
      s.lockDurationMinutes >= 1 &&
      s.lockDurationMinutes <= 1440,
    "réglages de sécurité lus (bornes du contrat)",
    `${reglages.status} ${reglages.error} ${JSON.stringify(s)}`,
  );
  const ips = await adminApi.listBlockedIps();
  check(
    ips.ok && Array.isArray(ips.data.blockedIps),
    `adresses surveillées lisibles (${ips.data?.blockedIps?.length ?? "?"})`,
    `${ips.status} ${ips.error}`,
  );
  check(
    ips.ok &&
      ips.data.blockedIps.every(
        (b) => !b.unlocksAt || b.unlocksAt > new Date().toISOString() || b.status === "WARNING",
      ),
    "aucune entrée expirée dans la liste",
    JSON.stringify(ips.data?.blockedIps?.slice(0, 3)),
  );
  const espaces = await adminApi.listSpaces();
  const noms = espaces.data?.spaces?.map((e) => e.type);
  check(
    espaces.ok && espaces.data.spaces.length === 6,
    "6 espaces à parcourir",
    `${espaces.status} ${espaces.error} ${JSON.stringify(noms)}`,
  );
  // Le compte ADMIN de recette a été promu en SQL, hors de l'application (aucun événement) : la plateforme le croit
  // encore CLIENT. On vérifie la règle sur les autres administrateurs, promus ou créés par l'application.
  const listeAdmins = await adminApi.listUsers({ role: "ADMIN" });
  const idsAdmins = new Set((listeAdmins.data?.users ?? []).map((u) => u.id).filter((id) => id !== comptes.ADMIN.id));
  const candidats = espaces.data?.spaces?.flatMap((e) => e.candidates) ?? [];
  const admins = candidats.filter((u) => u.role === "ADMIN" || idsAdmins.has(u.userId));
  check(
    listeAdmins.ok && espaces.ok && admins.length === 0,
    `jamais un compte ADMIN parmi les espaces (${idsAdmins.size} admin(s) vérifié(s))`,
    JSON.stringify(admins),
  );

  // ---- Journal d'audit ----
  const lim = await adminApi.auditLog({ limit: 501 });
  check(
    lim.status === 400 && lim.error === "La limite : maximum 500.",
    "limite 501 : 400 au message exact",
    `${lim.status} ${lim.error}`,
  );
  const act = await adminApi.auditLog({ action: "code-invalide" });
  check(
    act.status === 400 && act.error === "Action invalide.",
    "action mal formée : 400 au message exact",
    `${act.status} ${act.error}`,
  );
  const qui = await adminApi.auditLog({ actorId: "pas un id!" });
  check(
    qui.status === 400 && qui.error === "Compte invalide.",
    "auteur mal formé : 400 au message exact",
    `${qui.status} ${qui.error}`,
  );

  /** Une entrée `action` qui mentionne `cle` (identifiant ou nom), en attendant la projection. */
  const trouver = async (action, cle, libelle) => {
    const r = await patienter(
      () => adminApi.auditLog({ action, limit: 100 }),
      (x) => x.data?.entries?.some((e) => JSON.stringify(e).includes(cle)),
    );
    const e = r.data?.entries?.find((x) => JSON.stringify(x).includes(cle));
    check(
      r.ok && r.data.entries.every((x) => x.action === action) && e,
      `journal : ${action} — ${libelle}`,
      `${r.status} ${r.error} (${r.data?.entries?.length ?? 0} entrées ${action})`,
    );
    return e;
  };
  const cree = await trouver("USER_CREATED_BY_ADMIN", client.id, "compte créé par l'admin");
  check(cree?.actorId === comptes.ADMIN.id, "… auteur = l'admin", JSON.stringify(cree));

  const eq = etat.equipe;
  if (eq?.roleId && eq?.delegationId) {
    await trouver("TEAM_ROLE_CREATED", eq.roleName, "rôle sur mesure créé (nom dans les détails)");
    await trouver("TEAM_DELEGATION_GRANTED", eq.membre.id, "rôle délégué");
    await trouver("TEAM_DELEGATION_SUSPENDED", eq.membre.id, "délégation suspendue");
    await trouver("TEAM_DELEGATION_REVOKED", eq.membre.id, "délégation retirée");
    await trouver("TEAM_ROLE_ARCHIVED", eq.roleId, "rôle archivé");
    await trouver("USER_STATUS_CHANGED", eq.cible.id, "suspension / réactivation du compte");
    await trouver("PIN_RESET_BY_ADMIN", eq.cible.id, "PIN réinitialisé");
    await trouver("VIEW_AS_START", eq.cible.id, "début de « Voir comme »");
    await trouver("VIEW_AS_STOP", eq.cible.id, "fin de « Voir comme »");
    const pin = await adminApi.auditLog({ action: "PIN_RESET_BY_ADMIN", limit: 100 });
    check(
      pin.ok && !pin.data.entries.some((e) => eq.cible.pin && (e.details ?? "").includes(eq.cible.pin)),
      "le PIN n'apparaît jamais dans le journal",
    );
    const parMembre = await patienter(
      () => adminApi.auditLog({ actorId: eq.membre.id }),
      (r) => r.data?.entries?.some((e) => e.action === "USER_UPDATED_BY_ADMIN"),
    );
    const faite = parMembre.data?.entries?.find((e) => e.action === "USER_UPDATED_BY_ADMIN");
    check(
      parMembre.ok &&
        parMembre.data.entries.every((e) => e.actorId === eq.membre.id) &&
        faite?.targetId === eq.cible.id,
      "journal filtré par auteur : la modification faite par le membre",
      `${parMembre.status} ${parMembre.error} ${JSON.stringify(parMembre.data?.entries?.map((e) => e.action))}`,
    );
    check(Boolean(faite?.teamRole), "… notée au titre de sa délégation (teamRole)", JSON.stringify(faite));
  } else {
    check(true, "actions d'équipe non vérifiées : 62-equipe n'a pas tourné avant (lancer avec le filtre 6)");
  }

  // Support et contenu écrivent encore leur audit dans les journaux du serveur seulement (port provisoire documenté).
  const ticket = etat.support?.ticketId;
  if (ticket) {
    const t = await adminApi.auditLog({ action: "TICKET_CREATED", limit: 100 });
    check(
      t.ok,
      `journal : TICKET_CREATED ${t.data?.entries?.some((e) => JSON.stringify(e).includes(ticket)) ? "présent" : "absent (audit support provisoire, connu)"}`,
      `${t.status} ${t.error}`,
    );
  }

  // ---- Un client : refusé partout ----
  await login(client);
  const c1 = await adminApi.getSecuritySettings();
  check(c1.status === 403 && c1.error === REFUS, "client : réglages de sécurité → 403", `${c1.status} ${c1.error}`);
  const c2 = await adminApi.listBlockedIps();
  check(c2.status === 403 && c2.error === REFUS, "client : adresses surveillées → 403", `${c2.status} ${c2.error}`);
  const c3 = await adminApi.auditLog();
  check(c3.status === 403 && c3.error === REFUS, "client : journal d'audit → 403", `${c3.status} ${c3.error}`);
  const c4 = await adminApi.listSpaces();
  check(c4.status === 403 && c4.error === REFUS, "client : espaces → 403", `${c4.status} ${c4.error}`);
}
