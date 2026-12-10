/** Contrat API, administration : schémas zod des requêtes (dont la configuration du site). */
import type { UserRole } from "../../types";
import { email, intRange, longText, oneOf, personName, phoneSN, pin, shortText, z } from "@/shared/validation";
import { ADMIN_ROLES } from "./dtos";
import { emptyToUndefined, operatorRef, PAYOUT_REF_REQUIRED, PAYOUT_REJECT_REASON } from "../payments.schemas";

export const PRO_ROLES: UserRole[] = ["PROFESSIONAL", "FORMATEUR", "VENDEUR"];

/** Identifiant passé dans un chemin (`:id`, `:userId`) : lettres, chiffres, tirets, soulignés, points. */
export const pathIdSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9._-]{1,80}$/, "Identifiant invalide.");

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
    phone: phoneSN("Le téléphone").optional(),
    region: shortText("La région", { min: 2, max: 60 }).optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), {
    message: "Aucune modification demandée.",
    path: ["_form"],
  });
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
/** 409 ProfilArchive : un profil supprimé (archivé) ne se réactive plus ; seul le titulaire le redemande. */
export const PROFILE_ARCHIVED = "Ce profil a été supprimé : le titulaire doit en refaire la demande.";

/** POST /api/admin/security/settings. */
export const securitySettingsSchema = z.object({
  maxAttempts: intRange("Le nombre de tentatives", 1, 20),
  lockDurationMinutes: intRange("La durée du blocage", 1, 1440),
  purgeCoursesEnabled: z.boolean(),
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
export const providerVerifySchema = z.object({
  verified: z.boolean({ message: "« verified » doit valoir vrai ou faux." }),
});

/** POST /api/admin/academy/enrollments/:id/decision — VALIDER = paiement reçu (PAYE), REFUSER = inscription annulée. */
export const enrollmentDecisionSchema = z.object({
  decision: oneOf(["VALIDER", "REFUSER"] as const, "La décision"),
});

/**
 * POST /api/admin/academy/payouts/:id/process (façade de TraiterReversement, paiements) :
 * PAYE = versement effectué, avec sa référence (obligatoire, unique) ; REJETE = demande refusée, motif ≥ 5 caractères.
 */
export const trainerPayoutProcessSchema = z
  .object({
    decision: oneOf(["PAYE", "REJETE"] as const, "La décision"),
    note: shortText("Le motif", { min: 0, max: 200, required: false }).optional(),
    transactionRef: z.preprocess(emptyToUndefined, operatorRef().optional()),
  })
  .superRefine((v, ctx) => {
    if (v.decision === "PAYE" && !v.transactionRef)
      ctx.addIssue({ code: "custom", path: ["transactionRef"], message: PAYOUT_REF_REQUIRED });
    if (v.decision === "REJETE" && (v.note ?? "").trim().length < 5)
      ctx.addIssue({ code: "custom", path: ["note"], message: PAYOUT_REJECT_REASON });
  });

/** Filtre ?status= des listes Academy admin. */
export const academyListQuerySchema = z.object({
  status: oneOf(["EN_ATTENTE", "PAYE", "GRATUIT", "REJETE", "ALL"] as const, "Le filtre").optional(),
});

/** GET /api/admin/audit-log ?limit=&action= */
export const auditQuerySchema = z.object({
  limit: intRange("La limite", 1, 500).optional(),
  action: z
    .string()
    .trim()
    .regex(/^[A-Z_]{0,60}$/, "Action invalide.")
    .optional(),
  /** Activité d'une personne (onglet Équipe → Activité) : actions dont elle est l'auteur. */
  actorId: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_-]{1,80}$/, "Compte invalide.")
    .optional(),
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
      if (!res.success)
        ctx.addIssue({ code: "custom", path, message: res.error.issues[0]?.message || "Texte invalide." });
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

export const F = "f-admin" as const;
