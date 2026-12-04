/**
 * Contrat API — Équipe (identite) : catalogue des permissions, rôles sur mesure, délégations et « mes droits ».
 * Référence : api/contracts/v1/identite.yaml (nouveau.identite.equipe.*, nouveau.identite.moi.droits). Ressource
 * identite.equipe RÉSERVÉE : seul un compte ADMIN gère l'équipe (un membre reçoit toujours 403).
 */
import type { EndpointError, EndpointSpec } from "../../endpoints";
import { TEAM_MSG } from "./schemas";

const P = "/api/v1/identite/admin/equipe";
const E401: EndpointError = { status: 401, when: "Pas de session valide" };
const E403: EndpointError = { status: 403, when: `Pas ADMIN (membre d'équipe compris) : ${TEAM_MSG.notAdmin}` };
const ROLE_400: EndpointError[] = [
  { status: 400, when: `Corps invalide : ${TEAM_MSG.roleInvalid} (+ fieldErrors)` },
  { status: 400, when: `Aucune permission : ${TEAM_MSG.noPermission}` },
  { status: 400, when: "Ressource ou action inconnue : « Permission inconnue : {ressource} : {action}. »" },
  {
    status: 400,
    when: "Ressource réservée : « Cette permission est réservée au super-administrateur : {ressource}. »",
  },
];
const DELEG_400: EndpointError[] = [
  { status: 400, when: `Corps invalide : ${TEAM_MSG.delegationInvalid} (+ fieldErrors)` },
  { status: 400, when: `Dates incohérentes : ${TEAM_MSG.dates}` },
  { status: 400, when: `Périmètre non accepté par une permission du rôle : ${TEAM_MSG.scope}` },
];
const AUTH = [E401, E403];
const ROLE_USED =
  "Encore attribué : « Ce rôle est encore attribué à {nombre} personne(s) : retirez d'abord ces délégations. »";
const NOT_FOUND = (what: string): EndpointError => ({ status: 404, when: what });
const base = { auth: ["ADMIN"] as EndpointSpec["auth"], status: "done" as const, owner: "f-admin" as const };
const perm = (action: "lire" | "creer" | "modifier" | "supprimer") => ({ resource: "identite.equipe", action });
const DELEGATION = "{ delegation: DelegationDTO }";

export const EQUIPE_ENDPOINTS: EndpointSpec[] = [
  {
    ...base,
    id: "nouveau.identite.equipe.catalogue",
    method: "GET",
    path: `${P}/permissions`,
    permission: perm("lire"),
    response:
      "{ actions: TeamAction[] (6), resources: TeamResourceDTO[] } — par module puis libellé, réservées comprises",
    errors: [E401, E403],
  },
  {
    ...base,
    id: "nouveau.identite.equipe.roles",
    method: "GET",
    path: `${P}/roles`,
    permission: perm("lire"),
    request: "?includeArchived=true pour voir aussi les rôles ARCHIVE",
    response: "{ roles: TeamRoleDTO[] } — modèles d'abord, puis par nom",
    errors: [E401, E403],
  },
  {
    ...base,
    id: "nouveau.identite.equipe.roles.creer",
    method: "POST",
    path: `${P}/roles`,
    permission: perm("creer"),
    request: "TeamRoleInput { name (2–60), description? (≤ 300), permissions: TeamPermissionDTO[], copyOf? }",
    response: "201 { role: TeamRoleDTO } — « lire » ajouté d'office, doublons fusionnés",
    errors: [...ROLE_400, E401, E403, { status: 409, when: TEAM_MSG.nameTaken }],
    notes: "Journalisé TEAM_ROLE_CREATED (copie de… si copyOf).",
  },
  {
    ...base,
    id: "nouveau.identite.equipe.roles.modifier",
    method: "PUT",
    path: `${P}/roles/:roleId`,
    permission: perm("modifier"),
    request: "TeamRoleInput (liste complète des permissions, qui remplace l'ancienne)",
    response: "{ role: TeamRoleDTO, affectedMembers: number } — droits des titulaires changés immédiatement",
    errors: [
      ...ROLE_400,
      ...AUTH,
      NOT_FOUND(TEAM_MSG.roleNotFound),
      { status: 409, when: `Rôle modèle : ${TEAM_MSG.template}` },
      { status: 409, when: `Rôle archivé : ${TEAM_MSG.archived}` },
      { status: 409, when: TEAM_MSG.nameTaken },
    ],
    notes: "Journalisé TEAM_ROLE_UPDATED (avant → après).",
  },
  {
    ...base,
    id: "nouveau.identite.equipe.roles.archiver",
    method: "POST",
    path: `${P}/roles/:roleId/archivage`,
    permission: perm("supprimer"),
    response: "{ role: TeamRoleDTO }",
    errors: [
      ...AUTH,
      NOT_FOUND(TEAM_MSG.roleNotFound),
      { status: 409, when: `Rôle modèle : ${TEAM_MSG.template}` },
      { status: 409, when: `Déjà archivé : ${TEAM_MSG.archived}` },
      { status: 409, when: ROLE_USED },
    ],
    notes: "Journalisé TEAM_ROLE_ARCHIVED.",
  },
  {
    ...base,
    id: "nouveau.identite.equipe.membres",
    method: "GET",
    path: `${P}/membres`,
    permission: perm("lire"),
    request: "?includeEnded=true pour voir aussi les délégations RETIREE et EXPIREE",
    response: "{ members: TeamMemberDTO[] } — par nom ; comptes avec une délégation (ouverte, sauf includeEnded)",
    errors: [E401, E403],
    notes: "Lecture = expiration : une délégation ouverte dont la date de fin est passée est rendue EXPIREE.",
  },
  {
    ...base,
    id: "nouveau.identite.equipe.delegations.accorder",
    method: "POST",
    path: `${P}/delegations`,
    permission: perm("creer"),
    request: "DelegationGrantInput { userId, roleId, scope? ({ type: ALL } par défaut), startsAt?, endsAt? }",
    response: `201 ${DELEGATION}`,
    errors: [
      ...DELEG_400,
      ...AUTH,
      { status: 403, when: `Son propre compte : ${TEAM_MSG.self}` },
      NOT_FOUND(`${TEAM_MSG.accountNotFound} / ${TEAM_MSG.roleNotFound}`),
      { status: 409, when: `Compte ADMIN : ${TEAM_MSG.adminTarget}` },
      { status: 409, when: `Compte suspendu ou anonymisé : ${TEAM_MSG.inactiveTarget}` },
      { status: 409, when: `Rôle archivé : ${TEAM_MSG.archived}` },
      { status: 409, when: `Même rôle, même périmètre, délégation ouverte : ${TEAM_MSG.duplicate}` },
    ],
    notes:
      "Journalisé TEAM_DELEGATION_GRANTED. Périmètre REGION accepté seulement si toutes les ressources du rôle filtrent par région (comptes, profils, missions).",
  },
  {
    ...base,
    id: "nouveau.identite.equipe.delegations.modifier",
    method: "PUT",
    path: `${P}/delegations/:delegationId`,
    permission: perm("modifier"),
    request: "DelegationUpdateInput { scope?, endsAt? (null = sans limite) } — au moins un champ",
    response: DELEGATION,
    errors: [
      ...DELEG_400,
      ...AUTH,
      NOT_FOUND(TEAM_MSG.delegationNotFound),
      { status: 409, when: `RETIREE ou EXPIREE : ${TEAM_MSG.ended}` },
      { status: 409, when: TEAM_MSG.duplicate },
    ],
    notes: "Journalisé TEAM_DELEGATION_UPDATED (avant → après).",
  },
  ...(
    [
      ["suspendre", "suspension", "TEAM_DELEGATION_SUSPENDED", TEAM_MSG.notActive],
      ["retirer", "retrait", "TEAM_DELEGATION_REVOKED", TEAM_MSG.ended],
    ] as const
  ).map(([verb, seg, code, conflict]): EndpointSpec => ({
    ...base,
    id: `nouveau.identite.equipe.delegations.${verb}`,
    method: "POST",
    path: `${P}/delegations/:delegationId/${seg}`,
    permission: perm(verb === "retirer" ? "supprimer" : "modifier"),
    request: "{ reason? (≤ 300) }",
    response: DELEGATION,
    errors: [
      { status: 400, when: TEAM_MSG.reasonTooLong },
      ...AUTH,
      NOT_FOUND(TEAM_MSG.delegationNotFound),
      { status: 409, when: conflict },
    ],
    notes: `Droits coupés immédiatement. Journalisé ${code}.`,
  })),
  {
    ...base,
    id: "nouveau.identite.equipe.delegations.reprendre",
    method: "POST",
    path: `${P}/delegations/:delegationId/reprise`,
    permission: perm("modifier"),
    response: DELEGATION,
    errors: [
      ...AUTH,
      NOT_FOUND(TEAM_MSG.delegationNotFound),
      { status: 409, when: `Pas SUSPENDUE : ${TEAM_MSG.notSuspended}` },
      { status: 409, when: `Date de fin passée : ${TEAM_MSG.ended}` },
      { status: 409, when: `Rôle archivé : ${TEAM_MSG.archived}` },
    ],
    notes: "Journalisé TEAM_DELEGATION_RESUMED.",
  },
  {
    id: "nouveau.identite.moi.droits",
    method: "GET",
    path: "/api/v1/identite/moi/droits",
    auth: "user",
    response:
      "MyTeamRightsDTO { superAdmin, permissions: TeamRightDTO[] (vide pour un ADMIN), delegations: DelegationDTO[] (ACTIVE et SUSPENDUE) }",
    errors: [E401],
    notes:
      "Lu après la connexion : affiche l'espace « Équipe » et ses onglets. Le serveur revérifie chaque route (garde centrale : " +
      `permission déclarée par la route, sinon 403 « ${TEAM_MSG.denied} » ; hors périmètre : 403 « ${TEAM_MSG.outOfScope} »).`,
    status: "done",
    owner: "socle",
  },
];
