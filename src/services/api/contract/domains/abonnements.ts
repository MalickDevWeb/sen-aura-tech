/**
 * Contrat API — contexte ABONNEMENTS (routes v1 du backend Rust, api/contracts/v1/abonnements.yaml) :
 * catalogue des formules (le serveur fixe les prix), abonnements du compte et renouvellement.
 * Le renouvellement crée un abonnement EN ATTENTE DE PAIEMENT (jamais de faux « payé ») ; il porte un
 * `Idempotency-Key` ajouté automatiquement par le transport (transport/idempotence.ts).
 *
 * Les schémas zod ci-dessous sont LA règle de validation des écrans ; le backend applique les mêmes règles.
 */
import type { EndpointSpec } from "../endpoints";
import type { ProfileSubscriptionRowDTO } from "../types";
import { oneOf, z } from "@/shared/validation";

const OWNER = "socle" as const;
const E401 = { status: 401, when: "Pas de session valide" };
export const INVALID_PLAN = "Formule d'abonnement invalide.";

/* ---------------- Données ---------------- */

/** Types de profil abonnables (CLIENT et ADMIN n'ont jamais d'abonnement). */
export const PLAN_PROFILE_TYPES = ["VENDEUR", "PROFESSIONAL", "FORMATEUR", "AMBASSADOR"] as const;
export type PlanProfileType = (typeof PLAN_PROFILE_TYPES)[number];

/** Formule du catalogue (FormuleDto) : source unique des prix. */
export interface SubscriptionPlanDTO {
  id: string;
  profileType: PlanProfileType;
  name: string;
  badge?: string;
  priceMonthlyFCFA: number;
  priceYearlyFCFA: number;
  popular?: boolean;
  trialDays: number;
  description: string;
  features: string[];
}

/** Abonnement d'un profil du compte (AbonnementLigneDto), avec le type du profil abonné. */
export interface SubscriptionRowDTO extends ProfileSubscriptionRowDTO {
  profile_type?: PlanProfileType;
}

export const TRIAL_UNAVAILABLE = "L'essai gratuit n'est pas disponible pour cette formule.";

/**
 * Demande d'essai gratuit pas encore démarrée : en attente, moyen FREE, prix 0, sans fin d'essai.
 * L'essai démarre (TRIAL) seulement quand l'admin valide le profil ; aucun paiement n'est attendu.
 */
export const isTrialRequest = (
  s: Pick<ProfileSubscriptionRowDTO, "status" | "payment_method" | "price_fcfa" | "trial_ends_at">,
) => s.status === "PENDING_PAYMENT" && s.payment_method === "FREE" && s.price_fcfa === 0 && !s.trial_ends_at;

/* ---------------- Validation ---------------- */

/** GET /api/v1/abonnements/formules?profileType= */
export const subscriptionPlansQuerySchema = z.object({
  profileType: z.enum(PLAN_PROFILE_TYPES, { message: "Type de profil invalide." }).optional(),
});

export const RENEWAL_CYCLES = ["MONTHLY", "YEARLY"] as const;
export const RENEWAL_PAYMENT_METHODS = ["WAVE", "ORANGE_MONEY", "FREE_MONEY", "CARD"] as const;

/** POST /api/v1/abonnements/abonnements/:id/renouvellement — absent = même formule / même cycle. */
export const subscriptionRenewSchema = z.object({
  planId: z
    .string({ message: INVALID_PLAN })
    .trim()
    .regex(/^[a-z0-9_-]{1,100}$/, INVALID_PLAN)
    .optional(),
  billingCycle: z.enum(RENEWAL_CYCLES, { message: INVALID_PLAN }).optional(),
  paymentMethod: oneOf(RENEWAL_PAYMENT_METHODS, "Le moyen de paiement").optional(),
});
export type SubscriptionRenewInput = z.infer<typeof subscriptionRenewSchema>;

/* ---------------- Routes ---------------- */

const spec = (e: Omit<EndpointSpec, "status" | "owner">): EndpointSpec => ({ ...e, status: "done", owner: OWNER });

export const ABONNEMENTS_ENDPOINTS: EndpointSpec[] = [
  spec({
    id: "nouveau.abonnements.formules",
    method: "GET",
    path: "/api/v1/abonnements/formules",
    auth: "public",
    request: "?profileType= VENDEUR | PROFESSIONAL | FORMATEUR | AMBASSADOR (absent = toutes)",
    response: "{ plans: SubscriptionPlanDTO[] } — catalogue hors formules techniques, source unique des prix",
    errors: [{ status: 400, when: "Type de profil invalide." }],
  }),
  spec({
    id: "nouveau.abonnements.mesAbonnements",
    method: "GET",
    path: "/api/v1/abonnements/abonnements",
    auth: "user",
    response:
      "{ subscriptions: SubscriptionRowDTO[] } — abonnements de tous les profils du compte (avec profile_type), du plus récent au plus ancien",
    errors: [E401],
    notes: "Un abonnement ACTIVE dont l'échéance est passée (ou TRIAL dont l'essai est fini) est renvoyé EXPIRED.",
  }),
  spec({
    id: "nouveau.abonnements.renouveler",
    method: "POST",
    path: "/api/v1/abonnements/abonnements/:id/renouvellement",
    auth: "user",
    request:
      "subscriptionRenewSchema { planId? (même type de profil), billingCycle? MONTHLY | YEARLY, paymentMethod? } + en-tête Idempotency-Key",
    response: "201 { subscription: SubscriptionRowDTO } — PENDING_PAYMENT, prix du catalogue",
    errors: [
      { status: 400, when: "Formule d'abonnement invalide. / En-tête Idempotency-Key absent" },
      E401,
      { status: 403, when: "Jeton « Voir comme » (écriture)" },
      { status: 404, when: "Abonnement introuvable. (inconnu ou d'un autre compte)" },
      { status: 409, when: "Une demande d'abonnement est déjà en attente de paiement pour ce profil." },
      { status: 422, when: "Profil suspendu ou en attente de validation" },
    ],
    notes: "Le paiement de l'abonnement est demandé à part (contexte paiements, objet SUBSCRIPTION).",
  }),
];
