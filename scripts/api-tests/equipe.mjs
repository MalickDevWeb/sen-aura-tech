/**
 * Équipe (api/contracts/v1/identite.yaml, nouveau.identite.equipe.* et moi.droits) : erreurs EXACTES du contrat,
 * garde centrale du faux serveur (membre autorisé / refusé / ressource réservée / délégation suspendue ou expirée),
 * périmètre REGION (lecture filtrée, écriture hors région refusée) et journal « au titre de ».
 */
const P = "/api/v1/identite/admin/equipe";
const ADMIN = ["771000009", "9999"];
const MEMBER = ["771000012", "1111"];
const DENIED = "Votre rôle ne permet pas cette action.";
const is = (r, status, error) => r.status === status && (error === undefined || r.error === error);
const got = (r) => `${r.status} ${r.error ?? ""}`;

export default async function ({ call, login, check, jiti }) {
  console.log("Équipe : rôles, délégations, garde centrale");
  const { db } = await jiti.import("@/services/api/transport/mock/db.ts");
  const { listMockRoutes } = await jiti.import("@/services/api/transport/mock/router.ts");
  const { ENDPOINTS } = await jiti.import("@/services/api/contract/endpoints.ts");
  const norm = (p) => p.replace(/:[A-Za-z_]+\??/g, ":p");

  // Chaque route qui déclare une permission est servie par le faux serveur (même méthode, même chemin).
  const mock = new Set(listMockRoutes().map((r) => `${r.method} ${norm(r.path)}`));
  const orphan = ENDPOINTS.filter((e) => e.permission && !mock.has(`${e.method} ${norm(e.path)}`));
  check(orphan.length === 0, "chaque permission du contrat a sa route simulée", orphan.map((e) => e.id).join(", "));

  /* ---------- Membre de démo : droits et garde ---------- */
  await login(...MEMBER);
  const me = await call("GET", "/api/v1/identite/moi/droits");
  const tickets = me.data?.permissions?.find((p) => p.resource === "support.tickets");
  check(
    me.ok && !me.data.superAdmin && tickets?.actions.join() === "lire,modifier",
    "membre : droits Support client",
    got(me),
  );
  check(me.data?.delegations?.[0]?.roleName === "Support client", "membre : sa délégation listée");
  check(
    is(await call("GET", `${P}/roles`), 403, "Accès réservé aux administrateurs."),
    "membre : gestion de l'équipe refusée (réservée)",
  );
  check(is(await call("GET", "/api/db/quotes"), 403, DENIED), "membre : devis refusés (403 permission manquante)");
  check(is(await call("GET", "/api/admin/security/settings"), 403, DENIED), "membre : sécurité refusée (réservée)");
  const all = await call("GET", "/api/tickets");
  const mine = db().tickets.filter((t) => t.userId === "usr-test-equipe").length;
  check(
    all.ok && all.data.tickets.length === db().tickets.length && all.data.tickets.length > mine,
    "membre : vue « tous » des tickets",
  );
  const tId = all.data?.tickets?.[0]?.id;
  const st = await call("PUT", `/api/tickets/${tId}/status`, { status: "EN_COURS" });
  check(st.ok, "membre : statut d'un ticket modifié (support.tickets : modifier)", got(st));
  const stamped = db().auditLog.find((e) => e.actorId === "usr-test-equipe" && e.action === "TICKET_STATUS");
  check(stamped?.teamRole === "Support client", "journal : action « au titre de » Support client");

  await login("771000002", "2222");
  check(
    is(await call("GET", "/api/db/quotes"), 403, "Accès réservé à ce type de compte."),
    "compte sans délégation : message habituel",
  );
  const noRights = await call("GET", "/api/v1/identite/moi/droits");
  check(
    noRights.ok && !noRights.data.superAdmin && !noRights.data.permissions.length,
    "compte sans délégation : aucun droit",
  );

  /* ---------- Super-administrateur : catalogue et rôles ---------- */
  await login(...ADMIN);
  const adminRights = await call("GET", "/api/v1/identite/moi/droits");
  check(adminRights.data?.superAdmin === true && adminRights.data.permissions.length === 0, "admin : superAdmin");
  const cat = await call("GET", `${P}/permissions`);
  check(
    cat.ok && cat.data.resources.length === 41 && cat.data.actions.length === 6,
    "catalogue : 41 ressources, 6 actions",
  );
  check(cat.data?.resources.find((r) => r.id === "identite.equipe")?.reserved === true, "catalogue : équipe réservée");
  const roles = (await call("GET", `${P}/roles`)).data?.roles ?? [];
  check(roles.length >= 10 && roles.slice(0, 10).every((r) => r.template), "rôles : 10 modèles d'abord");
  const auditor = roles.find((r) => r.name === "Auditeur");
  check(!!auditor && auditor.permissions.every((p) => p.action === "lire"), "modèle Auditeur : lecture seule");

  const create = (body) => call("POST", `${P}/roles`, body);
  check(
    is(await create({ name: "<b>x</b>", permissions: [] }), 400, "Vérifiez les informations du rôle."),
    "rôle : corps invalide (400)",
  );
  check(
    is(await create({ name: "Vide", permissions: [] }), 400, "Cochez au moins une permission."),
    "rôle : aucune permission (400)",
  );
  const unk = await create({ name: "Inconnu", permissions: [{ resource: "devis.devis", action: "valider" }] });
  check(is(unk, 400, "Permission inconnue : devis.devis : valider."), "rôle : action non proposée (400)", got(unk));
  const res = await create({ name: "Réservé", permissions: [{ resource: "plateforme.securite", action: "lire" }] });
  check(
    is(res, 400, "Cette permission est réservée au super-administrateur : plateforme.securite."),
    "rôle : ressource réservée (400)",
  );
  check(
    is(
      await create({ name: "support CLIENT", permissions: [{ resource: "avis.avis", action: "lire" }] }),
      409,
      "Un rôle porte déjà ce nom.",
    ),
    "rôle : nom déjà pris (409)",
  );
  const regionRole = await create({
    name: "Comptes de Thiès",
    permissions: [{ resource: "identite.comptes", action: "modifier" }],
    copyOf: "role-tpl-support",
  });
  const rr = regionRole.data?.role;
  check(
    regionRole.status === 201 && rr?.permissions.length === 2 && rr.membersCount === 0,
    "rôle créé (« lire » ajouté d'office)",
    got(regionRole),
  );
  check(
    is(
      await call("PUT", `${P}/roles/role-tpl-support`, { name: "X", permissions: [] }),
      409,
      "Un rôle modèle ne se modifie pas : faites-en une copie.",
    ),
    "modèle : non modifiable (409)",
  );
  check(
    is(await call("PUT", `${P}/roles/role-inconnu`, { name: "X", permissions: [] }), 404, "Rôle introuvable."),
    "rôle introuvable (404)",
  );

  /* ---------- Délégations : erreurs ---------- */
  const grant = (body) => call("POST", `${P}/delegations`, body);
  const acc = await call("POST", "/api/admin/users", {
    fullName: "Ndeye Thiam",
    phone: "771230012",
    role: "CLIENT",
    region: "Thiès",
  });
  const staffId = acc.data?.user?.id;
  check(
    is(await grant({ userId: "usr-test-admin", roleId: rr.id }), 403, "Vous ne pouvez pas vous attribuer un rôle."),
    "délégation : soi-même (403)",
  );
  check(
    is(await grant({ userId: "inconnu", roleId: rr.id }), 404, "Compte introuvable."),
    "délégation : compte introuvable (404)",
  );
  check(
    is(await grant({ userId: staffId, roleId: "role-x" }), 404, "Rôle introuvable."),
    "délégation : rôle introuvable (404)",
  );
  check(
    is(await grant({ userId: "usr-test-pro" }), 400, "Vérifiez les informations de la délégation."),
    "délégation : corps invalide (400)",
  );
  const scopeKo = await grant({
    userId: staffId,
    roleId: "role-tpl-support",
    scope: { type: "REGION", value: "Thiès" },
  });
  check(
    is(scopeKo, 400, "Ce périmètre ne s'applique pas à toutes les permissions du rôle."),
    "délégation : périmètre refusé (400)",
  );
  const past = await grant({ userId: staffId, roleId: rr.id, endsAt: "2020-01-01T00:00:00Z" });
  check(
    is(past, 400, "La date de fin doit être postérieure au début et dans le futur."),
    "délégation : dates incohérentes (400)",
  );
  const thies = { type: "REGION", value: "Thiès" };
  const g = await grant({ userId: staffId, roleId: rr.id, scope: thies });
  const dId = g.data?.delegation?.id;
  check(
    g.status === 201 && g.data.delegation.scope.label === "Région : Thiès",
    "délégation accordée (Région : Thiès)",
    got(g),
  );
  check(
    is(
      await grant({ userId: staffId, roleId: rr.id, scope: { type: "REGION", value: "thies" } }),
      409,
      "Cette personne a déjà ce rôle sur ce périmètre.",
    ),
    "délégation : doublon (409)",
  );
  const edit = await call("PUT", `${P}/roles/${rr.id}`, {
    name: "Comptes de Thiès",
    permissions: [{ resource: "identite.comptes", action: "modifier" }],
  });
  check(edit.ok && edit.data.affectedMembers === 1, "rôle modifié : 1 personne touchée", got(edit));
  const wide = await call("PUT", `${P}/roles/${rr.id}`, {
    name: "Comptes de Thiès",
    permissions: [
      { resource: "identite.comptes", action: "modifier" },
      { resource: "support.tickets", action: "lire" },
    ],
  });
  check(wide.ok, "rôle élargi (le périmètre déjà accordé reste celui de la délégation)", got(wide));
  check(
    is(
      await call("POST", `${P}/roles/${rr.id}/archivage`),
      409,
      "Ce rôle est encore attribué à 1 personne(s) : retirez d'abord ces délégations.",
    ),
    "archivage d'un rôle attribué (409)",
  );
  check(
    is(
      await call("POST", `${P}/delegations/${dId}/suspension`, { reason: "x".repeat(301) }),
      400,
      "Le motif ne doit pas dépasser 300 caractères.",
    ),
    "motif trop long (400)",
  );
  check(
    is(await call("POST", `${P}/delegations/${dId}/reprise`), 409, "Cette délégation n'est pas suspendue."),
    "reprise d'une délégation active (409)",
  );
  check(
    is(await call("POST", `${P}/delegations/inconnue/retrait`), 404, "Délégation introuvable."),
    "délégation introuvable (404)",
  );

  /* ---------- Périmètre REGION ---------- */
  await login("771230012", acc.data?.initialPin);
  const list = await call("GET", "/api/db/users");
  check(
    list.ok && list.data.users.length > 0 && list.data.users.every((u) => u.region === "Thiès"),
    "périmètre : lecture filtrée sur Thiès",
    got(list),
  );
  const out = await call("PUT", "/api/admin/users/usr-test-client", { region: "Dakar" });
  check(
    is(out, 403, "Cet élément est hors du périmètre de votre rôle."),
    "périmètre : écriture hors région refusée (403)",
    got(out),
  );
  const inside = await call("PUT", "/api/admin/users/usr-test-ambassadeur", { fullName: "Ousmane Gueye" });
  check(inside.ok, "périmètre : écriture dans la région acceptée", got(inside));
  check(
    is(await call("DELETE", "/api/admin/users/usr-test-ambassadeur"), 403, DENIED),
    "action absente du rôle refusée (403)",
  );
  // Séparation des pouvoirs : même avec « comptes : modifier » et dans sa région, jamais sur un compte ADMIN.
  const ADMIN_ONLY = "Seul le super-administrateur peut agir sur un compte administrateur ou donner ce rôle.";
  check(
    is(await call("PUT", "/api/admin/users/usr-test-admin", { fullName: "Pirate" }), 403, ADMIN_ONLY),
    "membre : modifier un compte ADMIN refusé (403)",
  );
  check(
    is(await call("PUT", "/api/admin/users/usr-test-ambassadeur", { role: "ADMIN" }), 403, ADMIN_ONLY),
    "membre : donner le rôle ADMIN refusé (403)",
  );
  check(
    is(await call("PUT", "/api/admin/users/771000009/status", { status: "SUSPENDED" }), 403, ADMIN_ONLY),
    "membre : suspendre un ADMIN refusé (403)",
  );
  check(db().users.find((u) => u.id === "usr-test-admin")?.role === "ADMIN", "le compte ADMIN est intact");
  const own = await call("GET", "/api/tickets");
  check(
    own.ok && own.data.tickets.length === 0,
    "délégation REGION : ressource sans région ajoutée au rôle non accordée",
  );

  /* ---------- Suspension, reprise, expiration, retrait ---------- */
  await login(...ADMIN);
  const susp = await call("POST", `${P}/delegations/${dId}/suspension`, { reason: "Enquête" });
  check(susp.ok && susp.data.delegation.status === "SUSPENDUE", "suspension", got(susp));
  check(
    is(await call("POST", `${P}/delegations/${dId}/suspension`), 409, "Cette délégation n'est pas active."),
    "double suspension (409)",
  );
  await login("771230012", acc.data?.initialPin);
  check(is(await call("GET", "/api/db/users"), 403, DENIED), "délégation suspendue : accès coupé");
  const meS = await call("GET", "/api/v1/identite/moi/droits");
  check(
    meS.data?.delegations?.[0]?.status === "SUSPENDUE" && !meS.data.permissions.length,
    "délégation suspendue : listée sans droits",
  );
  await login(...ADMIN);
  check((await call("POST", `${P}/delegations/${dId}/reprise`)).ok, "reprise");
  const upd = await call("PUT", `${P}/delegations/${dId}`, { endsAt: new Date(Date.now() + 86400000).toISOString() });
  check(upd.ok && !!upd.data.delegation.endsAt, "date de fin modifiée", got(upd));
  db().team.delegations.find((d) => d.id === dId).endsAt = new Date(Date.now() - 1000).toISOString();
  await login("771230012", acc.data?.initialPin);
  check(is(await call("GET", "/api/db/users"), 403, DENIED), "délégation expirée : accès coupé");
  await login(...ADMIN);
  const members = (await call("GET", `${P}/membres`, undefined)).data?.members ?? [];
  check(!members.some((m) => m.userId === staffId), "délégation expirée : hors de la liste des membres");
  check(db().team.delegations.find((d) => d.id === dId).status === "EXPIREE", "lecture = expiration (EXPIREE)");
  check(
    is(
      await call("PUT", `${P}/delegations/${dId}`, { endsAt: null }),
      409,
      "Cette délégation est terminée (retirée ou expirée).",
    ),
    "modifier une délégation expirée (409)",
  );
  check(
    is(
      await call("POST", `${P}/delegations/${dId}/reprise`),
      409,
      "Cette délégation est terminée (retirée ou expirée).",
    ),
    "reprendre une délégation expirée (409)",
  );
  const arch = await call("POST", `${P}/roles/${rr.id}/archivage`);
  check(arch.ok && arch.data.role.status === "ARCHIVE", "rôle archivé une fois libéré", got(arch));
  check(
    is(await grant({ userId: staffId, roleId: rr.id }), 409, "Ce rôle a été archivé."),
    "délégation : rôle archivé (409)",
  );
  check(
    is(await grant({ userId: "usr-test-admin-x", roleId: rr.id }), 404, "Compte introuvable."),
    "compte inconnu (404)",
  );
  const toAdmin = db().users.find((u) => u.role === "ADMIN" && u.id !== "usr-test-admin");
  if (toAdmin)
    check(
      is(
        await grant({ userId: toAdmin.id, roleId: "role-tpl-support" }),
        409,
        "Ce compte est administrateur : il a déjà tous les droits.",
      ),
      "compte ADMIN (409)",
    );
  await call("PUT", "/api/admin/users/771230012/status", { status: "SUSPENDED" });
  check(
    is(
      await grant({ userId: staffId, roleId: "role-tpl-support" }),
      409,
      "Ce compte est suspendu ou supprimé : il ne peut pas recevoir de rôle.",
    ),
    "compte suspendu (409)",
  );

  const supportDeleg = "deleg-test-support";
  const rev = await call("POST", `${P}/delegations/${supportDeleg}/retrait`, { reason: "Fin de mission" });
  check(rev.ok && rev.data.delegation.status === "RETIREE", "retrait", got(rev));
  check(
    is(
      await call("POST", `${P}/delegations/${supportDeleg}/retrait`),
      409,
      "Cette délégation est terminée (retirée ou expirée).",
    ),
    "double retrait (409)",
  );
  const activity = await call("GET", "/api/admin/audit-log?actorId=usr-test-equipe");
  check(
    activity.ok &&
      activity.data.entries.length > 0 &&
      activity.data.entries.every((e) => e.actorId === "usr-test-equipe"),
    "journal filtré par membre",
  );
  await login(...MEMBER);
  check(
    is(await call("PUT", `/api/tickets/${tId}/status`, { status: "RESOLU" }), 403),
    "délégation retirée : plus de droit",
  );
  // Remise en état pour les suites suivantes : délégation de démo rétablie.
  Object.assign(
    db().team.delegations.find((d) => d.id === supportDeleg),
    { status: "ACTIVE", reason: undefined },
  );
}
