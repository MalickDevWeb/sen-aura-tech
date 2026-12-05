/**
 * Parcours « équipe d'administration » : l'admin crée un rôle sur mesure (ressource × action), le délègue à une
 * personne créée pour l'occasion ; ce membre ne voit et ne fait que ce que le rôle permet, n'agit jamais sur un
 * compte ADMIN ; délégation suspendue → plus d'accès ; retrait et archivage du rôle. Comptes : recherche, statut
 * (suspension / réactivation), réinitialisation du PIN d'un compte créé ici ; refus d'écriture pendant « Voir comme »
 * (le reste de « Voir comme » est couvert par 05-coque-session).
 * Uniquement par les fonctions de l'interface (equipeApi, adminApi, ticketsApi, recrutementApi).
 */
import { randomInt } from "node:crypto";

const LECTURE_SEULE = "Mode consultation : lecture seule, aucune modification n'est possible.";
const SUPER_ADMIN = "Seul le super-administrateur peut agir sur un compte administrateur ou donner ce rôle.";
const PAS_ADMIN = "Accès réservé aux administrateurs.";
const P = (resource, ...actions) => actions.map((action) => ({ resource, action }));

export default async function ({ jiti, login, nouveauCompte, check, comptes, etat }) {
  const { equipeApi } = await jiti.import("@/services/api/endpoints/equipe.ts");
  const { adminApi } = await jiti.import("@/services/api/endpoints/admin.ts");
  const { ticketsApi } = await jiti.import("@/services/api/endpoints/tickets.ts");
  const { recrutementApi } = await jiti.import("@/services/api/endpoints/recrutement.ts");
  const adminId = comptes.ADMIN.id;

  const membre = await nouveauCompte("CLIENT", "Recette Membre Équipe");
  const cible = await nouveauCompte("CLIENT", "Recette Client Cible"); // laisse la session ADMIN
  etat.equipe = { membre, cible };

  // ---- Rôle sur mesure ----
  const cat = await equipeApi.catalog();
  check(
    cat.ok && cat.data.resources.some((r) => r.id === "identite.comptes" && !r.reserved),
    "catalogue des permissions lisible",
    `${cat.status} ${cat.error}`,
  );
  const nom = `Recette Rôle ${randomInt(1e5, 1e6)}`;
  const vide = await equipeApi.createRole({ name: nom, permissions: [] });
  check(
    vide.status === 400 && vide.error === "Cochez au moins une permission.",
    "rôle sans permission : 400 au message exact",
    `${vide.status} ${vide.error}`,
  );
  const reserve = await equipeApi.createRole({ name: nom, permissions: P("plateforme.securite", "lire") });
  check(
    reserve.status === 400 &&
      reserve.error === "Cette permission est réservée au super-administrateur : plateforme.securite.",
    "permission réservée : 400 au message exact",
    `${reserve.status} ${reserve.error}`,
  );
  const inconnue = await equipeApi.createRole({ name: nom, permissions: P("recette.inconnue", "lire") });
  check(
    inconnue.status === 400 && inconnue.error === "Permission inconnue : recette.inconnue : lire.",
    "permission inconnue : 400 au message exact",
    `${inconnue.status} ${inconnue.error}`,
  );
  const perms = [
    ...P("identite.comptes", "modifier"),
    ...P("support.tickets", "lire"),
    ...P("plateforme.journal", "lire"),
  ];
  const cree = await equipeApi.createRole({ name: nom, description: "Recette : rôle de test", permissions: perms });
  const role = cree.data?.role;
  check(
    cree.ok && role?.status === "ACTIF" && !role.template,
    "rôle sur mesure créé (ACTIF)",
    `${cree.status} ${cree.error}`,
  );
  check(
    role?.permissions?.some((p) => p.resource === "identite.comptes" && p.action === "lire"),
    "« lire » ajouté d'office sur identite.comptes",
    JSON.stringify(role?.permissions),
  );
  if (!role?.id) return;
  etat.equipe.roleId = role.id;
  etat.equipe.roleName = nom;
  const doublon = await equipeApi.createRole({ name: nom, permissions: perms });
  check(
    doublon.status === 409 && doublon.error === "Un rôle porte déjà ce nom.",
    "même nom : 409 au message exact",
    `${doublon.status} ${doublon.error}`,
  );
  const roles = await equipeApi.listRoles();
  check(
    roles.ok && roles.data.roles.some((r) => r.id === role.id),
    "le rôle figure dans la liste des rôles",
    roles.error,
  );

  // ---- Délégation ----
  const soi = await equipeApi.grant({ userId: adminId, roleId: role.id });
  check(
    soi.status === 403 && soi.error === "Vous ne pouvez pas vous attribuer un rôle.",
    "s'attribuer un rôle : 403 au message exact",
    `${soi.status} ${soi.error}`,
  );
  const don = await equipeApi.grant({ userId: membre.id, roleId: role.id });
  const deleg = don.data?.delegation;
  check(
    don.status === 201 && deleg?.status === "ACTIVE" && deleg.scope?.type === "ALL",
    "rôle délégué au membre (ACTIVE, périmètre ALL)",
    `${don.status} ${don.error}`,
  );
  if (!deleg?.id) return;
  etat.equipe.delegationId = deleg.id;
  const deux = await equipeApi.grant({ userId: membre.id, roleId: role.id });
  check(
    deux.status === 409 && deux.error === "Cette personne a déjà ce rôle sur ce périmètre.",
    "même délégation : 409 au message exact",
    `${deux.status} ${deux.error}`,
  );
  const membres = await equipeApi.listMembers();
  check(
    membres.ok &&
      membres.data.members.some((m) => m.userId === membre.id && m.delegations.some((d) => d.id === deleg.id)),
    "le membre figure dans l'équipe",
    membres.error,
  );

  // ---- Comptes : recherche, statut, PIN (sur le compte créé ici) ----
  const cherche = await adminApi.listUsers({ q: cible.phone.slice(-7) });
  check(
    cherche.ok && cherche.data.users.some((u) => u.id === cible.id),
    "recherche d'un compte par son numéro",
    `${cherche.status} ${cherche.error}`,
  );
  const admins = await adminApi.listUsers({ role: "ADMIN" });
  check(
    admins.ok && admins.data.users.some((u) => u.id === adminId) && admins.data.users.every((u) => u.role === "ADMIN"),
    "filtre par rôle ADMIN",
    admins.error,
  );
  const suspendu = await adminApi.setUserStatus(cible.phone, "SUSPENDED");
  check(
    suspendu.ok && suspendu.data?.user?.status === "SUSPENDED",
    "compte suspendu",
    `${suspendu.status} ${suspendu.error}`,
  );
  const vueSusp = await adminApi.startViewAs(cible.id);
  check(
    vueSusp.status === 409 && vueSusp.error === "Ce compte est suspendu : son espace ne peut pas être consulté.",
    "« Voir comme » un compte suspendu : 409 au message exact",
    `${vueSusp.status} ${vueSusp.error}`,
  );
  const actif = await adminApi.setUserStatus(cible.phone, "ACTIVE");
  check(actif.ok && actif.data?.user?.status === "ACTIVE", "compte réactivé", `${actif.status} ${actif.error}`);
  const malStatut = await adminApi.setUserStatus(cible.phone, "BANNI");
  check(
    malStatut.status === 400 && malStatut.error === "Le statut n'est pas valide.",
    "statut hors liste : 400 au message exact",
    `${malStatut.status} ${malStatut.error}`,
  );
  const faible = await adminApi.resetPin({ phone: cible.phone, newPin: "1234" });
  check(
    faible.status === 400 && faible.error === "Choisissez un code PIN moins prévisible.",
    "PIN trivial : 400 au message exact",
    `${faible.status} ${faible.error}`,
  );
  const pin = await adminApi.resetPin({ phone: cible.phone });
  check(
    pin.ok && /^\d{4}$/.test(pin.data?.newPin ?? "") && pin.data.account?.id === cible.id,
    "PIN réinitialisé (nouveau PIN rendu)",
    `${pin.status} ${pin.error}`,
  );
  if (pin.data?.newPin) cible.pin = pin.data.newPin;

  // ---- « Voir comme » : écriture refusée ----
  const soiMeme = await adminApi.startViewAs(adminId);
  check(
    soiMeme.status === 400 && soiMeme.error === "Vous êtes déjà connecté à votre propre espace.",
    "« Voir comme » soi-même : 400 au message exact",
    `${soiMeme.status} ${soiMeme.error}`,
  );
  const vue = await adminApi.startViewAs(cible.id);
  check(
    vue.ok && vue.data?.account?.id === cible.id,
    "consultation de l'espace du client ouverte",
    `${vue.status} ${vue.error}`,
  );
  const ecrit = await ticketsApi.create({
    subject: "Recette interdit",
    description: "Recette : écriture pendant la consultation",
  });
  check(
    ecrit.status === 403 && ecrit.error === LECTURE_SEULE,
    "pendant la consultation : écriture refusée (403 « Mode consultation »)",
    `${ecrit.status} ${ecrit.error}`,
  );
  const fin = await adminApi.stopViewAs();
  check(
    fin.ok && fin.data?.account?.id === adminId,
    "fin de consultation : session admin reprise",
    `${fin.status} ${fin.error}`,
  );

  // ---- Le membre : seulement ce que le rôle permet ----
  await login(membre);
  const droits = await equipeApi.myRights();
  const surComptes = droits.data?.permissions?.find((p) => p.resource === "identite.comptes");
  check(
    droits.ok &&
      droits.data.superAdmin === false &&
      surComptes?.actions?.includes("modifier") &&
      surComptes.actions.includes("lire"),
    "mes droits : identite.comptes (lire, modifier), pas super-admin",
    JSON.stringify(droits.data),
  );
  check(
    droits.data?.permissions?.length === 3 && droits.data.delegations?.some((d) => d.id === deleg.id),
    "mes droits : exactement les 3 ressources du rôle et sa délégation",
    JSON.stringify(droits.data?.permissions?.map((p) => p.resource)),
  );
  const lus = await adminApi.listUsers({ q: cible.phone.slice(-7) });
  check(
    lus.ok && lus.data.users.some((u) => u.id === cible.id),
    "membre : liste des comptes permise (200)",
    `${lus.status} ${lus.error}`,
  );
  const modif = await adminApi.updateUser(cible.id, { region: "Thiès" });
  check(
    modif.ok && modif.data?.user?.region === "Thiès",
    "membre : modifier un compte client permis (200)",
    `${modif.status} ${modif.error}`,
  );
  const journal = await adminApi.auditLog({ limit: 5 });
  check(journal.ok, "membre : journal d'audit permis (200)", `${journal.status} ${journal.error}`);
  const offres = await recrutementApi.offers();
  check(
    offres.status === 403 && offres.error === "Votre rôle ne permet pas cette action.",
    "membre : offres de recrutement non permises (403 au message exact)",
    `${offres.status} ${offres.error}`,
  );
  const secu = await adminApi.getSecuritySettings();
  check(secu.status === 403, "membre : réglages de sécurité (réservés) refusés (403)", `${secu.status} ${secu.error}`);
  const rolesM = await equipeApi.listRoles();
  check(
    rolesM.status === 403 && rolesM.error === PAS_ADMIN,
    "membre : gestion de l'équipe refusée (403 au message exact)",
    `${rolesM.status} ${rolesM.error}`,
  );
  const surAdmin = await adminApi.updateUser(adminId, { role: "ADMIN" });
  check(
    surAdmin.status === 403 && surAdmin.error === SUPER_ADMIN,
    "membre : agir sur un compte ADMIN → 403 au message exact",
    `${surAdmin.status} ${surAdmin.error}`,
  );
  const promo = await adminApi.updateUser(cible.id, { role: "ADMIN" });
  check(
    promo.status === 403 && promo.error === SUPER_ADMIN,
    "membre : donner le rôle ADMIN → 403 au message exact",
    `${promo.status} ${promo.error}`,
  );

  // ---- Suspension de la délégation ----
  await login("ADMIN");
  const susp = await equipeApi.suspend(deleg.id, "Recette : suspension");
  check(
    susp.ok && susp.data?.delegation?.status === "SUSPENDUE",
    "délégation suspendue",
    `${susp.status} ${susp.error}`,
  );
  const resusp = await equipeApi.suspend(deleg.id);
  check(
    resusp.status === 409 && resusp.error === "Cette délégation n'est pas active.",
    "suspendre deux fois : 409 au message exact",
    `${resusp.status} ${resusp.error}`,
  );
  const archTot = await equipeApi.archiveRole(role.id);
  check(
    archTot.status === 409 &&
      archTot.error === "Ce rôle est encore attribué à 1 personne(s) : retirez d'abord ces délégations.",
    "archiver un rôle encore attribué : 409 au message exact",
    `${archTot.status} ${archTot.error}`,
  );

  await login(membre);
  const sans = await equipeApi.myRights();
  check(
    sans.ok &&
      sans.data.permissions.length === 0 &&
      sans.data.delegations.some((d) => d.id === deleg.id && d.status === "SUSPENDUE"),
    "après suspension : plus aucun droit (délégation SUSPENDUE affichée)",
    JSON.stringify(sans.data),
  );
  const plus = await adminApi.listUsers();
  check(plus.status === 403, "après suspension : liste des comptes refusée (403)", `${plus.status} ${plus.error}`);

  await login(cible); // nouveau PIN donné par l'admin
  check(true, "le client se connecte avec le PIN réinitialisé");

  // ---- Retrait et archivage ----
  await login("ADMIN");
  const retrait = await equipeApi.revoke(deleg.id, "Recette : fin du test");
  check(
    retrait.ok && retrait.data?.delegation?.status === "RETIREE",
    "délégation retirée",
    `${retrait.status} ${retrait.error}`,
  );
  const arch = await equipeApi.archiveRole(role.id);
  check(arch.ok && arch.data?.role?.status === "ARCHIVE", "rôle archivé", `${arch.status} ${arch.error}`);
  const avecArch = await equipeApi.listRoles(true);
  check(
    avecArch.ok && avecArch.data.roles.some((r) => r.id === role.id && r.status === "ARCHIVE"),
    "rôle archivé visible avec includeArchived",
    avecArch.error,
  );
}
