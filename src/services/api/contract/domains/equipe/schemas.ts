/**
 * Équipe (identite) : messages EXACTS du contrat (api/contracts/v1/identite.yaml, routes nouveau.identite.equipe.*)
 * et schémas zod partagés par les écrans (éditeur de rôle, attribution) et le faux serveur.
 */
import { longText, oneOf, shortText, z } from "@/shared/validation";

export const TEAM_MSG = {
  notAdmin: "Accès réservé aux administrateurs.",
  roleInvalid: "Vérifiez les informations du rôle.",
  noPermission: "Cochez au moins une permission.",
  unknown: (resource: string, action: string) => `Permission inconnue : ${resource} : ${action}.`,
  reserved: (resource: string) => `Cette permission est réservée au super-administrateur : ${resource}.`,
  nameTaken: "Un rôle porte déjà ce nom.",
  roleNotFound: "Rôle introuvable.",
  template: "Un rôle modèle ne se modifie pas : faites-en une copie.",
  archived: "Ce rôle a été archivé.",
  roleUsed: (count: number) => `Ce rôle est encore attribué à ${count} personne(s) : retirez d'abord ces délégations.`,
  delegationInvalid: "Vérifiez les informations de la délégation.",
  dates: "La date de fin doit être postérieure au début et dans le futur.",
  scope: "Ce périmètre ne s'applique pas à toutes les permissions du rôle.",
  self: "Vous ne pouvez pas vous attribuer un rôle.",
  accountNotFound: "Compte introuvable.",
  adminTarget: "Ce compte est administrateur : il a déjà tous les droits.",
  inactiveTarget: "Ce compte est suspendu ou supprimé : il ne peut pas recevoir de rôle.",
  duplicate: "Cette personne a déjà ce rôle sur ce périmètre.",
  delegationNotFound: "Délégation introuvable.",
  ended: "Cette délégation est terminée (retirée ou expirée).",
  notActive: "Cette délégation n'est pas active.",
  notSuspended: "Cette délégation n'est pas suspendue.",
  reasonTooLong: "Le motif ne doit pas dépasser 300 caractères.",
  /** Garde centrale (gateway) : permission manquante, ou élément hors périmètre. */
  denied: "Votre rôle ne permet pas cette action.",
  outOfScope: "Cet élément est hors du périmètre de votre rôle.",
  /** Séparation des pouvoirs : un membre n'agit jamais sur un compte ADMIN et ne donne jamais ce rôle. */
  adminOnly: "Seul le super-administrateur peut agir sur un compte administrateur ou donner ce rôle.",
} as const;

const ID = /^[A-Za-z0-9_-]{1,80}$/;
export const teamIdSchema = (label: string) =>
  z.string({ message: `${label} est obligatoire.` }).regex(ID, `${label} n'est pas valide.`);

const isoDate = (label: string) =>
  z
    .string({ message: `${label} n'est pas valide.` })
    .refine((v) => !Number.isNaN(Date.parse(v)), `${label} n'est pas valide.`);

/** Une permission saisie (ressource × action) ; l'existence est vérifiée avec le catalogue (domaine identite). */
export const teamPermissionInputSchema = z.object({
  resource: z
    .string()
    .trim()
    .regex(/^[a-z0-9_.]{3,60}$/, "Ressource invalide."),
  action: z.string().trim().min(1, "Action invalide.").max(20, "Action invalide."),
});

/** Corps de POST /roles et PUT /roles/:roleId (liste complète des permissions, qui remplace l'ancienne). */
export const teamRoleInputSchema = z.object({
  name: shortText("Le nom du rôle", { min: 2, max: 60 }),
  description: longText("La description", { min: 0, max: 300, required: false }).optional(),
  permissions: z.array(teamPermissionInputSchema, { message: TEAM_MSG.noPermission }).max(300),
  /** Rôle copié : sert seulement au journal. */
  copyOf: teamIdSchema("Le rôle copié").optional(),
});
export type TeamRoleInput = z.input<typeof teamRoleInputSchema>;

/** Périmètre d'une délégation : ALL (sans valeur), REGION, CATEGORY ou ITEM (avec valeur). */
export const teamScopeSchema = z
  .object({
    type: oneOf(["ALL", "REGION", "CATEGORY", "ITEM"] as const, "Le périmètre"),
    value: shortText("La valeur du périmètre", { min: 2, max: 60 }).optional(),
  })
  .refine((s) => s.type === "ALL" || !!s.value, { message: "Précisez la région du périmètre.", path: ["value"] })
  .transform((s) => (s.type === "ALL" ? { type: s.type } : s));

/** Corps de POST /delegations. */
export const delegationGrantSchema = z.object({
  userId: teamIdSchema("La personne"),
  roleId: teamIdSchema("Le rôle"),
  scope: teamScopeSchema.optional(),
  startsAt: isoDate("La date de début").optional(),
  endsAt: isoDate("La date de fin").optional(),
});
export type DelegationGrantInput = z.input<typeof delegationGrantSchema>;

/** Corps de PUT /delegations/:id : périmètre et/ou fin (null = sans limite ; absent = inchangé). */
export const delegationUpdateSchema = z
  .object({
    scope: teamScopeSchema.optional(),
    endsAt: isoDate("La date de fin").nullable().optional(),
  })
  .refine((v) => v.scope !== undefined || v.endsAt !== undefined, {
    message: "Aucune modification demandée.",
    path: ["_form"],
  });
export type DelegationUpdateInput = z.input<typeof delegationUpdateSchema>;

/** Corps de la suspension et du retrait : motif facultatif. */
export const delegationReasonSchema = z.object({
  reason: z.string().trim().max(300, TEAM_MSG.reasonTooLong).optional(),
});
