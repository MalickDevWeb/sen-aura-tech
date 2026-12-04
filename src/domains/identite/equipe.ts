/**
 * Domaine IDENTITÉ — équipe : rôles sur mesure (ressource × action), délégations et droits effectifs.
 * Règles pures (api/specs/identite.yaml, agrégats RoleEquipe et Delegation), utilisées par la grille des rôles
 * (écran) ET par le faux serveur, qui refuse le reste.
 */

/** Ordre des colonnes de la grille (toujours ces six actions). */
export const TEAM_ACTIONS = ["lire", "creer", "modifier", "supprimer", "valider", "exporter"] as const;
export type TeamAction = (typeof TEAM_ACTIONS)[number];

export const TEAM_ACTION_LABELS: Record<TeamAction, string> = {
  lire: "Lire",
  creer: "Créer",
  modifier: "Modifier",
  supprimer: "Supprimer",
  valider: "Valider",
  exporter: "Exporter",
};

export interface TeamPermission {
  resource: string;
  action: TeamAction;
}

/** Une ligne du catalogue (copie de api/contracts/v1/permissions.json). */
export interface TeamResource {
  id: string;
  module: string;
  label: string;
  actions: TeamAction[];
  reserved: boolean;
}

export type ScopeType = "ALL" | "REGION" | "CATEGORY" | "ITEM";
export interface TeamScope {
  type: ScopeType;
  value?: string;
  label?: string;
}

export type DelegationStatus = "ACTIVE" | "SUSPENDUE" | "RETIREE" | "EXPIREE";

/**
 * Ressources dont les données portent une région exploitable (compte, profil, mission) : seules à accepter le
 * périmètre REGION. Partout ailleurs, seul TOUT est accepté (PerimetreRefuse), CATEGORY et ITEM compris.
 */
export const REGION_RESOURCES: readonly string[] = ["identite.comptes", "identite.profils", "prestations.missions"];

export const isTeamAction = (v: unknown): v is TeamAction => TEAM_ACTIONS.includes(v as TeamAction);

export const hasPermission = (perms: TeamPermission[], resource: string, action: TeamAction) =>
  perms.some((p) => p.resource === resource && p.action === action);

const without = (perms: TeamPermission[], resource: string, action?: TeamAction) =>
  perms.filter((p) => p.resource !== resource || (action !== undefined && p.action !== action));

const withAction = (perms: TeamPermission[], res: TeamResource, action: TeamAction): TeamPermission[] => {
  const next = hasPermission(perms, res.id, action) ? perms : [...perms, { resource: res.id, action }];
  // « lire » ajouté d'office quand la ressource le propose : on ne modifie pas ce qu'on ne voit pas.
  return res.actions.includes("lire") && !hasPermission(next, res.id, "lire")
    ? [...next, { resource: res.id, action: "lire" }]
    : next;
};

/** Case cochable ? (action proposée par une ressource non réservée) */
export const cellEnabled = (res: TeamResource, action: TeamAction) => !res.reserved && res.actions.includes(action);

/** Coche / décoche une case. Cocher une action coche « lire » ; décocher « lire » vide la ligne. */
export function toggleCell(perms: TeamPermission[], res: TeamResource, action: TeamAction): TeamPermission[] {
  if (!cellEnabled(res, action)) return perms;
  if (!hasPermission(perms, res.id, action)) return withAction(perms, res, action);
  return action === "lire" ? without(perms, res.id) : without(perms, res.id, action);
}

/** Toutes les actions proposées de la ligne sont-elles cochées ? */
export const rowFull = (perms: TeamPermission[], res: TeamResource) =>
  res.actions.length > 0 && res.actions.every((a) => hasPermission(perms, res.id, a));

/** Case « Tout » d'une ligne : coche toutes les actions proposées, ou vide la ligne si elle était pleine. */
export function toggleRow(perms: TeamPermission[], res: TeamResource): TeamPermission[] {
  if (res.reserved) return perms;
  if (rowFull(perms, res)) return without(perms, res.id);
  return res.actions.reduce((acc, a) => withAction(acc, res, a), perms);
}

/** En-tête de colonne : coche l'action sur toutes les lignes qui la proposent, ou la décoche partout. */
export function toggleColumn(perms: TeamPermission[], resources: TeamResource[], action: TeamAction) {
  const eligible = resources.filter((r) => cellEnabled(r, action));
  const full = eligible.length > 0 && eligible.every((r) => hasPermission(perms, r.id, action));
  return eligible.reduce(
    (acc, r) =>
      full ? (action === "lire" ? without(acc, r.id) : without(acc, r.id, action)) : withAction(acc, r, action),
    perms,
  );
}

export type PermissionProblem =
  { code: "EMPTY" } | { code: "UNKNOWN"; resource: string; action: string } | { code: "RESERVED"; resource: string };

/**
 * Permissions d'un rôle avant enregistrement : au moins une, ressource connue et non réservée, action proposée ;
 * doublons fusionnés et « lire » ajouté d'office. Renvoie la liste normalisée ou le premier problème.
 */
export function normalizePermissions(
  input: { resource: string; action: string }[],
  catalog: TeamResource[],
): { ok: true; permissions: TeamPermission[] } | { ok: false; problem: PermissionProblem } {
  if (!input.length) return { ok: false, problem: { code: "EMPTY" } };
  let out: TeamPermission[] = [];
  for (const p of input) {
    const res = catalog.find((r) => r.id === p.resource);
    if (!res || !isTeamAction(p.action) || !res.actions.includes(p.action))
      return { ok: false, problem: { code: "UNKNOWN", resource: p.resource, action: p.action } };
    if (res.reserved) return { ok: false, problem: { code: "RESERVED", resource: res.id } };
    out = withAction(out, res, p.action);
  }
  const order = (p: TeamPermission) => `${p.resource}:${TEAM_ACTIONS.indexOf(p.action)}`;
  return { ok: true, permissions: out.sort((a, b) => order(a).localeCompare(order(b))) };
}

/** Le périmètre convient-il à toutes les permissions du rôle ? (TOUT toujours ; REGION si toutes le savent filtrer) */
export function scopeAccepted(perms: TeamPermission[], scope: TeamScope): boolean {
  if (scope.type === "ALL") return true;
  if (scope.type !== "REGION" || !scope.value) return false;
  return perms.every((p) => REGION_RESOURCES.includes(p.resource));
}

/** Comparaison de régions sans casse ni accents (« Thiès » = « thies »). */
export const sameRegion = (a?: string | null, b?: string | null) => {
  const n = (v?: string | null) =>
    String(v ?? "")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .trim()
      .toLowerCase();
  return !!n(a) && n(a) === n(b);
};

export const sameScope = (a: TeamScope, b: TeamScope) =>
  a.type === b.type && (a.type === "ALL" || sameRegion(a.value, b.value));

/** Libellé lisible d'un périmètre (« Tout », « Région : Thiès »). */
export function scopeLabel(scope: TeamScope): string {
  if (scope.type === "ALL") return "Tout";
  const kind = { REGION: "Région", CATEGORY: "Catégorie", ITEM: "Élément" }[scope.type];
  return `${kind} : ${scope.value ?? "?"}`;
}

/** Délégation encore ouverte (ACTIVE ou SUSPENDUE) ? */
export const isOpenDelegation = (status: DelegationStatus) => status === "ACTIVE" || status === "SUSPENDUE";

/** Date de fin passée sur une délégation ouverte → elle doit passer EXPIREE. */
export const shouldExpire = (d: { status: DelegationStatus; endsAt?: string | null }, now = Date.now()) =>
  isOpenDelegation(d.status) && !!d.endsAt && Date.parse(d.endsAt) <= now;

/** La délégation donne-t-elle des droits maintenant ? (ACTIVE, commencée, pas finie) */
export const delegationEffective = (
  d: { status: DelegationStatus; startsAt: string; endsAt?: string | null },
  now = Date.now(),
) => d.status === "ACTIVE" && Date.parse(d.startsAt) <= now && (!d.endsAt || now < Date.parse(d.endsAt));

/** Dates d'une délégation : fin après le début et dans le futur (absente = sans limite). */
export const datesValid = (startsAt: string, endsAt: string | null | undefined, now = Date.now()) =>
  !endsAt || (Date.parse(endsAt) > Date.parse(startsAt) && Date.parse(endsAt) > now);
