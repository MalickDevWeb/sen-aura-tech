/**
 * Contrat API — domaine f. Administration (comptes, profils, sécurité, Voir comme, visite des espaces).
 * Fichier propre à ce domaine : chaque route spécifiée ici remplace automatiquement l'entrée « todo »
 * correspondante (même méthode + chemin) dans contract/endpoints.ts. Types et schémas du domaine : déclarés ici.
 *
 * Règles communes :
 * - Toutes les routes `/api/admin/*` et `GET /api/db/users` : rôle ADMIN (jeton dont `role` = ADMIN). Un jeton
 *   « Voir comme » porte le rôle de l'utilisateur consulté : il n'a donc jamais accès à ces routes.
 * - Un admin ne peut ni changer son propre rôle, ni suspendre / supprimer son propre compte, ni retirer le dernier admin.
 * - Chaque écriture est journalisée (journal d'audit : acteur, action, cible, détail — jamais de PIN en clair).
 * - Corps revalidés côté serveur avec LES MÊMES schémas que les formulaires (ci-dessous) :
 *   400 `{ success:false, error, fieldErrors }` si invalide. Le backend utilise des requêtes SQL paramétrées.
 *
 * « Voir comme » (consultation d'un espace par l'admin) :
 * - `POST /api/admin/view-as/:userId` émet un jeton LECTURE SEULE de 15 min `{ sub: cible, role: rôle de la cible,
 *   readOnly: true, impersonatedBy: id admin }`. Le cookie de session de l'admin n'est PAS modifié : le navigateur
 *   garde le jeton admin de côté et envoie le jeton de consultation en `Authorization: Bearer` (prioritaire sur le cookie).
 * - Avec ce jeton, toute méthode autre que GET → 403 « Mode consultation » (sauf logout et view-as/stop).
 * - `POST /api/admin/view-as/stop` (avec le jeton de consultation) journalise la fin et rend un jeton admin neuf.
 */
import type { AccountDTO, ProfessionalDTO, ProfileRowDTO, UserRole } from "../types";
import type { EndpointError, EndpointSpec } from "../endpoints";
import { email, intRange, longText, oneOf, personName, phoneSN, pin, shortText, z } from "@/shared/validation";

/* ================================================================== */
/* Types du domaine                                                    */
/* ================================================================== */

export type AdminAccountStatus = "ACTIVE" | "SUSPENDED";

/** Compte tel que listé par l'admin (jamais d'empreinte de PIN). */
export interface AdminUserDTO extends AccountDTO {
  status: AdminAccountStatus;
  /** Compte de démonstration (mode démo uniquement). */
  isTestAccount?: boolean;
  lastLoginAt?: string | null;
  /** Bloqué temporairement après trop d'échecs de PIN (ISO), sinon null. */
  lockedUntil?: string | null;
  /** Types de profils métier rattachés au compte, avec leur statut. */
  profiles: { type: ProfileRowDTO["profile_type"]; status: ProfileRowDTO["status"] }[];
  /** Compte rattaché à une fiche partenaire (Partenaire = CLIENT + fiche). */
  partnerCompany?: string | null;
}

/** Profil métier + coordonnées du titulaire (GET /api/admin/profiles). */
export interface AdminProfileDTO extends ProfileRowDTO {
  full_name: string | null;
  email: string | null;
  phone: string | null;
}

export interface SecuritySettingsDTO {
  maxAttempts: number;
  lockDurationMinutes: number;
}

export interface BlockedIpDTO {
  ipAddress: string;
  reason: string;
  attempts: number;
  status: "BLOCKED" | "WARNING";
  unlocksAt: string | null;
  createdAt: string;
}

export interface AuditEntryDTO {
  id: string;
  at: string;
  actorId: string;
  actorName: string | null;
  action: string;
  targetId?: string;
  targetName?: string | null;
  details?: string;
}

/** Réponse de POST /api/admin/view-as/:userId. */
export interface ViewAsSessionDTO {
  token: string;
  account: AccountDTO;
  activeProfile: UserRole;
  readOnly: true;
  impersonatedBy: string;
  expiresAt: string;
}

/** Réponse de POST /api/admin/view-as/stop : session admin rendue. */
export interface ViewAsStopDTO {
  account: AccountDTO;
  token: string;
}

export type SpaceType = "CLIENT" | "PROFESSIONAL" | "VENDEUR" | "FORMATEUR" | "AMBASSADOR" | "PARTENAIRE";

export interface SpaceCandidateDTO {
  userId: string;
  fullName: string;
  phone: string;
  role: UserRole;
  isTestAccount: boolean;
  /** Profil métier en attente / suspendu : l'espace s'affichera avec son bandeau d'attente. */
  pending?: boolean;
  detail?: string | null;
}

/** Un type d'espace à parcourir, et les comptes qui permettent de l'ouvrir (le 1er = recommandé). */
export interface SpaceEntryDTO {
  type: SpaceType;
  label: string;
  description: string;
  candidates: SpaceCandidateDTO[];
}

/** Inscription Academy vue par l'admin (encaissement). */
export interface AdminEnrollmentDTO {
  id: string;
  courseId: string;
  courseTitle: string;
  trainerId: string | null;
  trainerName: string | null;
  userId: string | null;
  studentName: string;
  phone: string | null;
  amountFCFA: number;
  paymentStatus: "EN_ATTENTE" | "PAYE" | "GRATUIT";
  progressPercent: number;
  certificateId?: string;
  createdAt: string;
}

/** Demande de retrait d'un formateur vue par l'admin. */
export interface AdminTrainerPayoutDTO {
  id: string;
  trainerId: string;
  trainerName: string | null;
  amountFCFA: number;
  method: "WAVE" | "ORANGE_MONEY" | "VIREMENT";
  phone: string;
  status: "EN_ATTENTE" | "PAYE" | "REJETE";
  requestedAt: string;
  processedAt?: string;
  note?: string;
}

/* ================================================================== */
/* Schémas (formulaires ET faux serveur)                               */
/* ================================================================== */

export const ADMIN_ROLES = ["CLIENT", "PROFESSIONAL", "FORMATEUR", "VENDEUR", "AMBASSADOR", "ADMIN"] as const;
export const PRO_ROLES: UserRole[] = ["PROFESSIONAL", "FORMATEUR", "VENDEUR"];

/** Identifiant passé dans un chemin (`:id`, `:userId`) : lettres, chiffres, tirets, soulignés, points. */
export const pathIdSchema = z.string().trim().regex(/^[A-Za-z0-9._-]{1,80}$/, "Identifiant invalide.");

/** Création d'un compte par l'admin (POST /api/admin/users). Le PIN initial est généré par le serveur. */
export const adminUserCreateSchema = z.object({
  fullName: personName("Le nom complet"),
  phone: phoneSN("Le téléphone"),
  email: email(),
  role: oneOf(ADMIN_ROLES, "Le rôle"),
  region: shortText("La région", { min: 2, max: 60, required: false }).optional(),
});
export type AdminUserCreateInput = z.output<typeof adminUserCreateSchema>;

/** Modification d'un compte (PUT /api/admin/users/:id) : au moins un champ. */
export const adminUserUpdateSchema = z
  .object({
    role: oneOf(ADMIN_ROLES, "Le rôle").optional(),
    fullName: personName("Le nom complet").optional(),
    email: email(),
    region: shortText("La région", { min: 2, max: 60 }).optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), { message: "Aucune modification demandée.", path: ["_form"] });
export type AdminUserUpdateInput = z.output<typeof adminUserUpdateSchema>;

/** PUT /api/admin/users/:phone/status. ACTIVE/PENDING = validation pro ; SUSPENDED = compte bloqué. */
export const adminUserStatusSchema = z.object({
  status: oneOf(["ACTIVE", "PENDING", "SUSPENDED"] as const, "Le statut"),
});

/** POST /api/admin/users/reset-pin. `newPin` absent → le serveur en génère un (4 chiffres, non trivial). */
export const adminResetPinSchema = z.object({
  phone: phoneSN("Le téléphone de l'utilisateur"),
  newPin: z.union([z.literal("").transform(() => undefined), pin]).optional(),
});
export type AdminResetPinInput = z.output<typeof adminResetPinSchema>;

/** PUT /api/admin/profiles/:id/status. */
export const adminProfileStatusSchema = z.object({
  status: oneOf(["ACTIVE", "PENDING", "SUSPENDED"] as const, "Le statut"),
});

/** POST /api/admin/security/settings. */
export const securitySettingsSchema = z.object({
  maxAttempts: intRange("Le nombre de tentatives", 1, 20),
  lockDurationMinutes: intRange("La durée du blocage", 1, 1440),
});

const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
const IPV6 = /^[0-9a-fA-F:]{2,39}$/;
/** POST /api/admin/security/unblock. */
export const unblockIpSchema = z.object({
  ip: z
    .string({ message: "L'adresse IP est obligatoire." })
    .trim()
    .refine((v) => IPV4.test(v) || (v.includes(":") && IPV6.test(v)), "Adresse IP invalide."),
});

/** PUT /api/admin/providers/:id/verify. */
export const providerVerifySchema = z.object({ verified: z.boolean({ message: "« verified » doit valoir vrai ou faux." }) });

/** POST /api/admin/academy/enrollments/:id/decision — VALIDER = paiement reçu (PAYE), REFUSER = inscription annulée. */
export const enrollmentDecisionSchema = z.object({
  decision: oneOf(["VALIDER", "REFUSER"] as const, "La décision"),
});

/** POST /api/admin/academy/payouts/:id/process — PAYE = virement effectué, REJETE = demande refusée (motif conseillé). */
export const trainerPayoutProcessSchema = z.object({
  decision: oneOf(["PAYE", "REJETE"] as const, "La décision"),
  note: shortText("Le motif", { min: 0, max: 200, required: false }).optional(),
});

/** Filtre ?status= des listes Academy admin. */
export const academyListQuerySchema = z.object({
  status: oneOf(["EN_ATTENTE", "PAYE", "GRATUIT", "REJETE", "ALL"] as const, "Le filtre").optional(),
});

/** GET /api/admin/audit-log ?limit=&action= */
export const auditQuerySchema = z.object({
  limit: intRange("La limite", 1, 500).optional(),
  action: z.string().trim().regex(/^[A-Z_]{0,60}$/, "Action invalide.").optional(),
});

/* ---------- Configuration du site (PUT /api/admin/config) ---------- */

const URL_KEY = /(url|image|logo|avatar|photo|banner|link|href|icon|video|media|cover|thumbnail)s?$/i;
const SAFE_URL = /^(https:\/\/|\/(?!\/)|mailto:|tel:|#|data:image\/(png|jpe?g|webp|gif);base64,)/i;
const leafText = longText("Ce texte", { min: 0, max: 5000, required: false });

/**
 * Configuration globale : tout texte est revalidé (pas de HTML / script, pas de caractère de contrôle,
 * 5 000 caractères max ; liens : https://, chemin relatif « / », mailto:, tel:), nombres finis, profondeur ≤ 8,
 * 2 000 valeurs max. Le serveur refuse en plus un corps > 1 Mo (413).
 */
export const siteConfigSchema = z.record(z.string(), z.unknown()).superRefine((config, ctx) => {
  let count = 0;
  const walk = (value: unknown, path: (string | number)[]) => {
    if (path.length > 8) {
      ctx.addIssue({ code: "custom", path, message: "Configuration trop imbriquée." });
      return;
    }
    if (++count > 2000) {
      if (count === 2001) ctx.addIssue({ code: "custom", path, message: "Configuration trop volumineuse." });
      return;
    }
    if (typeof value === "string") {
      const key = String(path[path.length - 1] ?? "");
      if (value.startsWith("data:image/")) {
        if (!SAFE_URL.test(value)) ctx.addIssue({ code: "custom", path, message: "Image intégrée invalide." });
        return;
      }
      const res = leafText.safeParse(value);
      if (!res.success) ctx.addIssue({ code: "custom", path, message: res.error.issues[0]?.message || "Texte invalide." });
      else if (URL_KEY.test(key) && value.trim() && !SAFE_URL.test(value.trim()))
        ctx.addIssue({ code: "custom", path, message: "Le lien doit commencer par https:// ou /." });
      return;
    }
    if (typeof value === "number") {
      if (!Number.isFinite(value)) ctx.addIssue({ code: "custom", path, message: "Nombre invalide." });
      return;
    }
    if (Array.isArray(value)) return value.forEach((v, i) => walk(v, [...path, i]));
    if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) walk(v, [...path, k]);
  };
  for (const [k, v] of Object.entries(config)) walk(v, [k]);
});

/* ================================================================== */
/* Routes                                                              */
/* ================================================================== */

const F = "f-admin" as const;
const E401: EndpointError = { status: 401, when: "Pas de session valide" };
const E403: EndpointError = { status: 403, when: "Rôle autre qu'ADMIN (dont jeton « Voir comme »)" };
const E400V: EndpointError = { status: 400, when: "Corps invalide → { error, fieldErrors } (mêmes règles que le formulaire)" };
const E404: EndpointError = { status: 404, when: "Cible introuvable" };
const ADMIN: UserRole[] = ["ADMIN"];

export const ADMIN_ENDPOINTS: EndpointSpec[] = [
  {
    id: "admin.users.list",
    method: "GET",
    path: "/api/db/users",
    auth: ADMIN,
    request: "?role=<UserRole>&q=<texte ≤ 60> (facultatifs)",
    response: "{ users: AdminUserDTO[] } — du plus récent au plus ancien, sans empreinte de PIN",
    errors: [E401, E403],
    status: "done",
    owner: F,
  },
  {
    id: "admin.users.create",
    method: "POST",
    path: "/api/admin/users",
    auth: ADMIN,
    request:
      "adminUserCreateSchema { fullName: lettres/espaces/'/- 2–80, phone: n° sénégalais 9 chiffres (70/71/75/76/77/78/33), " +
      "email?: e-mail ≤ 160, role: CLIENT|PROFESSIONAL|FORMATEUR|VENDEUR|AMBASSADOR|ADMIN, region?: texte 2–60 sans HTML/SQL }",
    response: "201 { user: AdminUserDTO, initialPin: string } — PIN initial (4 chiffres non triviaux) généré par le serveur, affiché une seule fois",
    errors: [E400V, E401, E403, { status: 409, when: "Téléphone ou e-mail déjà utilisé" }],
    notes: "Un rôle pro créé par l'admin est validé d'office (proApproved, profil ACTIVE « Attribué par l'administration »).",
    status: "done",
    owner: F,
  },
  {
    id: "admin.users.update",
    method: "PUT",
    path: "/api/admin/users/:id",
    auth: ADMIN,
    request: "adminUserUpdateSchema { role?, fullName?, email?, region? } (au moins un champ ; mêmes formats qu'à la création)",
    response: "{ user: AdminUserDTO }",
    errors: [
      E400V,
      E401,
      E403,
      { status: 403, when: "Changement de rôle de son propre compte, ou retrait du dernier admin" },
      E404,
      { status: 409, when: "E-mail déjà utilisé" },
    ],
    notes:
      "Passage à un rôle pro (PROFESSIONAL/VENDEUR/FORMATEUR) : compte validé (proApproved, proStatus ACTIF_ABONNE) et profil du rôle " +
      "créé/activé. Passage à CLIENT : statut pro effacé (les profils restent). Journalisé USER_ROLE_CHANGED / USER_UPDATED_BY_ADMIN.",
    status: "done",
    owner: F,
  },
  {
    id: "admin.users.delete",
    method: "DELETE",
    path: "/api/admin/users/:id",
    auth: ADMIN,
    response: "{}",
    errors: [E401, E403, { status: 403, when: "Son propre compte, ou dernier admin" }, E404],
    notes: "Supprime le compte et ses profils métier ; les commandes/devis historiques sont conservés (nom figé). Journalisé.",
    status: "done",
    owner: F,
  },
  {
    id: "admin.users.status",
    method: "PUT",
    path: "/api/admin/users/:phone/status",
    auth: ADMIN,
    request: ":phone = 9 chiffres ; adminUserStatusSchema { status: ACTIVE|PENDING|SUSPENDED }",
    response: "{ user: AdminUserDTO }",
    errors: [E400V, E401, E403, { status: 403, when: "Son propre compte" }, E404],
    notes:
      "ACTIVE : réactive le compte et, pour un rôle pro, le valide (proApproved, ACTIF_ABONNE, profil + abonnement ACTIVE). " +
      "PENDING : remet un compte pro en attente. SUSPENDED : plus aucune connexion ni session valide.",
    status: "done",
    owner: F,
  },
  {
    id: "admin.users.resetPin",
    method: "POST",
    path: "/api/admin/users/reset-pin",
    auth: ADMIN,
    request: "adminResetPinSchema { phone: n° sénégalais, newPin?: 4 chiffres non triviaux (sinon généré) }",
    response: "{ account: AccountDTO, newPin: string }",
    errors: [E400V, E401, E403, { status: 404, when: "Aucun compte pour ce numéro" }],
    notes: "Débloque aussi le compte (compteur d'échecs remis à zéro). Journalisé PIN_RESET_BY_ADMIN sans le PIN.",
    status: "done",
    owner: F,
  },
  {
    id: "admin.profiles.list",
    method: "GET",
    path: "/api/admin/profiles",
    auth: ADMIN,
    response: "{ profiles: AdminProfileDTO[] } — en attente d'abord, puis du plus récent au plus ancien",
    errors: [E401, E403],
    status: "done",
    owner: F,
  },
  {
    id: "admin.profiles.status",
    method: "PUT",
    path: "/api/admin/profiles/:id/status",
    auth: ADMIN,
    request: "adminProfileStatusSchema { status: ACTIVE|PENDING|SUSPENDED }",
    response: "{ profile: AdminProfileDTO, user: AdminUserDTO }",
    errors: [E400V, E401, E403, E404],
    notes:
      "ACTIVE : profil ACTIVE + dernier abonnement PENDING_PAYMENT/SUSPENDED → ACTIVE (échéance +30 j) ; si c'est le rôle principal " +
      "du compte : proApproved=true, proStatus=ACTIF_ABONNE (l'espace est utilisable dès la connexion suivante) ; un prestataire " +
      "activé reçoit une fiche marketplace (non certifiée) s'il n'en a pas. SUSPENDED : abonnement SUSPENDED, rôle principal → SUSPENDU. " +
      "PENDING : retour en attente (PENDING_PAYMENT, EN_ATTENTE).",
    status: "done",
    owner: F,
  },
  {
    id: "admin.profiles.delete",
    method: "DELETE",
    path: "/api/admin/profiles/:id",
    auth: ADMIN,
    response: "{}",
    errors: [E401, E403, E404],
    notes: "Supprime le profil et ses abonnements ; le compte est conservé.",
    status: "done",
    owner: F,
  },
  {
    id: "admin.security.settings",
    method: "GET",
    path: "/api/admin/security/settings",
    auth: ADMIN,
    response: "{ settings: SecuritySettingsDTO }",
    errors: [E401, E403],
    status: "done",
    owner: F,
  },
  {
    id: "admin.security.saveSettings",
    method: "POST",
    path: "/api/admin/security/settings",
    auth: ADMIN,
    request: "securitySettingsSchema { maxAttempts: entier 1–20, lockDurationMinutes: entier 1–1440 }",
    response: "{ settings: SecuritySettingsDTO }",
    errors: [E400V, E401, E403],
    notes: "À appliquer par le backend au verrouillage après échecs de PIN (le faux serveur d'authentification garde 5 essais / 15 min).",
    status: "done",
    owner: F,
  },
  {
    id: "admin.security.blockedIps",
    method: "GET",
    path: "/api/admin/security/blocked-ips",
    auth: ADMIN,
    response: "{ blockedIps: BlockedIpDTO[] } — entrées expirées exclues",
    errors: [E401, E403],
    status: "done",
    owner: F,
  },
  {
    id: "admin.security.unblock",
    method: "POST",
    path: "/api/admin/security/unblock",
    auth: ADMIN,
    request: "unblockIpSchema { ip: IPv4 ou IPv6 }",
    response: "{}",
    errors: [E400V, E401, E403, { status: 404, when: "Adresse absente de la liste" }],
    status: "done",
    owner: F,
  },
  {
    id: "admin.providers.verify",
    method: "PUT",
    path: "/api/admin/providers/:id/verify",
    auth: ADMIN,
    request: "providerVerifySchema { verified: boolean }",
    response: "{ provider: ProfessionalDTO }",
    errors: [E400V, E401, E403, E404],
    notes: "Certification d'un prestataire de la marketplace (badge « Certifié »). Journalisé.",
    status: "done",
    owner: F,
  },
  {
    id: "admin.academy.enrollments",
    method: "GET",
    path: "/api/admin/academy/enrollments",
    auth: ADMIN,
    request: "?status=EN_ATTENTE|PAYE|GRATUIT|ALL (EN_ATTENTE par défaut) — academyListQuerySchema",
    response: "{ enrollments: AdminEnrollmentDTO[] } — avec formation, formateur, montant (prix de la formation)",
    errors: [E400V, E401, E403],
    status: "done",
    owner: F,
  },
  {
    id: "admin.academy.enrollmentDecision",
    method: "POST",
    path: "/api/admin/academy/enrollments/:id/decision",
    auth: ADMIN,
    request: "enrollmentDecisionSchema { decision: VALIDER|REFUSER }",
    response: "{ enrollment: AdminEnrollmentDTO | null } (null si refusée : l'inscription est supprimée)",
    errors: [E400V, E401, E403, E404, { status: 409, when: "Inscription déjà payée ou gratuite" }],
    notes:
      "Seul moyen de passer une inscription payante EN_ATTENTE → PAYE (paiement Wave / Orange Money constaté). Les honoraires du " +
      "formateur ne comptent que les inscriptions PAYE. Journalisé ENROLLMENT_PAID / ENROLLMENT_REFUSED.",
    status: "done",
    owner: F,
  },
  {
    id: "admin.academy.payouts",
    method: "GET",
    path: "/api/admin/academy/payouts",
    auth: ADMIN,
    request: "?status=EN_ATTENTE|PAYE|REJETE|ALL (EN_ATTENTE par défaut) — academyListQuerySchema",
    response: "{ payouts: AdminTrainerPayoutDTO[] } — demandes de retrait des formateurs (collection trainerPayouts)",
    errors: [E400V, E401, E403],
    status: "done",
    owner: F,
  },
  {
    id: "admin.academy.payoutProcess",
    method: "POST",
    path: "/api/admin/academy/payouts/:id/process",
    auth: ADMIN,
    request: "trainerPayoutProcessSchema { decision: PAYE|REJETE, note?: texte ≤ 200 sans HTML/SQL }",
    response: "{ payout: AdminTrainerPayoutDTO }",
    errors: [E400V, E401, E403, E404, { status: 409, when: "Demande déjà traitée" }],
    notes: "EN_ATTENTE → PAYE (virement effectué) ou REJETE (le montant redevient disponible au formateur). Journalisé TRAINER_PAYOUT_PAID / _REJECTED.",
    status: "done",
    owner: F,
  },
  {
    id: "admin.audit",
    method: "GET",
    path: "/api/admin/audit-log",
    auth: ADMIN,
    request: "auditQuerySchema ?limit=1–500 (100 par défaut)&action=CODE_ACTION",
    response: "{ entries: AuditEntryDTO[] } — du plus récent au plus ancien",
    errors: [E400V, E401, E403],
    status: "done",
    owner: F,
  },
  {
    id: "admin.spaces",
    method: "GET",
    path: "/api/admin/spaces",
    auth: ADMIN,
    response:
      "{ spaces: SpaceEntryDTO[] } — Client, Prestataire Pro, Vendeur, Formateur, Ambassadeur, Partenaire ; pour chacun les comptes " +
      "qui l'ouvrent (comptes TEST d'abord, puis comptes réels ; jamais un admin)",
    errors: [E401, E403],
    notes: "Alimente « Parcourir les espaces » : chaque entrée s'ouvre via POST /api/admin/view-as/:userId.",
    status: "done",
    owner: F,
  },
  {
    id: "admin.viewAs.start",
    method: "POST",
    path: "/api/admin/view-as/:userId",
    auth: ADMIN,
    request: ":userId = id du compte à consulter (pathIdSchema)",
    response: "ViewAsSessionDTO { token (lecture seule, 15 min), account, activeProfile, readOnly: true, impersonatedBy, expiresAt }",
    errors: [
      { status: 400, when: "Son propre compte" },
      E401,
      E403,
      { status: 403, when: "Compte cible administrateur" },
      E404,
      { status: 409, when: "Compte cible suspendu" },
    ],
    notes:
      "Ne touche PAS au cookie de session de l'admin. Journalisé VIEW_AS_START (cible, rôle). Le jeton ne donne accès qu'aux lectures " +
      "de l'espace de la cible ; toute écriture → 403 « Mode consultation ».",
    status: "done",
    owner: F,
  },
  {
    id: "admin.viewAs.stop",
    method: "POST",
    path: "/api/admin/view-as/stop",
    auth: "user",
    request: "Jeton « Voir comme » en Authorization: Bearer",
    response: "ViewAsStopDTO { account (admin), token (admin, neuf) }",
    errors: [{ status: 400, when: "Le jeton n'est pas un jeton « Voir comme »" }, E401, { status: 403, when: "L'admin d'origine n'est plus admin ou est suspendu" }],
    notes: "Autorisé en lecture seule. Journalisé VIEW_AS_STOP. Si le jeton a expiré (401), le navigateur restaure la session admin via le cookie.",
    status: "done",
    owner: F,
  },
];

/** Libellés FR des actions du journal d'audit (affichage). */
export const AUDIT_ACTION_LABELS: Record<string, string> = {
  USER_REGISTERED: "Inscription",
  USER_CREATED_BY_ADMIN: "Compte créé par l'admin",
  USER_UPDATED_BY_ADMIN: "Compte modifié par l'admin",
  USER_ROLE_CHANGED: "Rôle modifié",
  USER_DELETED: "Compte supprimé",
  USER_STATUS_CHANGED: "Statut du compte modifié",
  PIN_UPDATED: "PIN modifié par l'utilisateur",
  PIN_RESET_BY_ADMIN: "PIN réinitialisé par l'admin",
  PROFILE_STATUS_CHANGED: "Statut d'un profil modifié",
  PROFILE_DELETED: "Profil supprimé",
  SECURITY_SETTINGS_UPDATED: "Réglages de sécurité modifiés",
  IP_UNBLOCKED: "Adresse IP débloquée",
  ORDER_STATUS_CHANGED: "Statut de commande modifié",
  PROVIDER_VERIFIED: "Prestataire certifié",
  PROVIDER_UNVERIFIED: "Certification retirée",
  VIEW_AS_START: "Consultation d'un espace (début)",
  VIEW_AS_STOP: "Consultation d'un espace (fin)",
  CONFIG_SAVED: "Configuration du site enregistrée",
  ENROLLMENT_PAID: "Inscription Academy encaissée",
  ENROLLMENT_REFUSED: "Inscription Academy refusée",
  TRAINER_PAYOUT_PAID: "Retrait formateur payé",
  TRAINER_PAYOUT_REJECTED: "Retrait formateur refusé",
  TRAINER_PAYOUT_REQUESTED: "Retrait formateur demandé",
  TRAINER_PROFILE_UPDATED: "Profil formateur modifié",
  CONFIG_UPDATED: "Configuration du site enregistrée",
  PROFILE_REQUESTED: "Profil métier demandé",
  VENDOR_PROFILE_SAVED: "Fiche boutique enregistrée",
  QUOTE_SUBMITTED: "Demande de devis reçue",
  QUOTE_PROPOSAL_PUBLISHED: "Proposition de devis publiée",
  QUOTE_DELETED: "Devis supprimé",
  TICKET_CREATED: "Ticket de support ouvert",
  TICKET_STATUS: "Statut d'un ticket modifié",
  ORDER_CREATED: "Commande passée",
  ORDER_STATUS: "Statut de commande modifié",
  ORDER_ADMIN_UPDATE: "Commande mise à jour par l'admin",
  INVOICE_GENERATED: "Facture générée",
  PRODUCT_CREATED: "Produit publié",
  PRODUCT_UPDATED: "Produit modifié",
  PRODUCT_DELETED: "Produit supprimé",
  COURSE_CREATED: "Formation créée",
  COURSE_UPDATED: "Formation modifiée",
  COURSE_DELETED: "Formation supprimée",
  COURSE_ENROLLED: "Inscription à une formation",
  ENROLLMENT_PROGRESS: "Progression d'un apprenant",
  CERTIFICATE_ISSUED: "Certificat délivré",
  BOOKING_CREATED: "Réservation d'un prestataire",
  PRO_BOOKING_STATUS: "Statut d'une réservation modifié",
  PRO_MISSION_ACCEPT: "Mission acceptée par un prestataire",
  PRO_MISSION_STATUS: "Étape d'une mission modifiée",
  PRO_PAYOUT_REQUEST: "Retrait prestataire demandé",
  PRO_PORTFOLIO_CREATE: "Réalisation ajoutée",
  PRO_PORTFOLIO_UPDATE: "Réalisation modifiée",
  PRO_PORTFOLIO_DELETE: "Réalisation supprimée",
  PRO_PROFILE_CREATE: "Profil prestataire créé",
  PRO_PROFILE_UPDATE: "Profil prestataire modifié",
  PRO_PROFILE_SYNC_ADMIN: "Profil prestataire mis à jour par l'admin",
  PARTNER_APPLIED: "Candidature partenaire",
  PARTNER_STATUS: "Statut d'un partenaire modifié",
  PARTNER_PAYOUT_REQUESTED: "Paiement partenaire demandé",
  "ambassador.apply": "Candidature ambassadeur",
  "ambassador.prospect.create": "Prospect déclaré",
  "ambassador.prospect.delete": "Prospect supprimé",
  "ambassador.prospect.status": "Étape d'un prospect modifiée",
  "ambassador.payout.request": "Retrait ambassadeur demandé",
  "ambassador.payout.paid": "Retrait ambassadeur versé",
  "ambassador.payout.rejected": "Retrait ambassadeur rejeté",
  "ambassador.application.valide": "Candidature ambassadeur validée",
  "ambassador.application.refuse": "Candidature ambassadeur refusée",
  "ambassador.application.complement_demande": "Complément demandé à un candidat ambassadeur",
  "ambassador.application.suspendu": "Ambassadeur suspendu",
};

export type { ProfessionalDTO };
