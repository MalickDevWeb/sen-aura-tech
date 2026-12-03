/**
 * Contrat API — domaine e. Ambassadeurs.
 * Fichier propre à ce domaine : chaque route spécifiée ici remplace automatiquement l'entrée « todo »
 * correspondante (même méthode + chemin) dans contract/endpoints.ts. Types du domaine : déclarés ici (export).
 *
 * Règles du domaine (mêmes pour le faux serveur et le futur backend Rust) :
 * - Un ambassadeur = une candidature au statut VALIDE, rattachée à un compte (userId), avec un matricule UNIQUE
 *   (`ambassadorCode`, ex. "SAT-AMB-0007"). Le rôle du compte n'est pas déterminant : c'est la candidature validée
 *   rattachée au compte qui ouvre l'espace ambassadeur (sinon 403 « Accès réservé aux ambassadeurs validés »).
 * - Cloisonnement : un ambassadeur ne lit / modifie que SES prospects, commissions et retraits (matricule de sa session ;
 *   jamais celui envoyé dans le corps). L'admin voit et gère tout.
 * - Les étapes « Projet signé » et « Payé » d'un prospect (qui génèrent / valident une commission) sont réservées à l'admin.
 * - Solde disponible = commissions gagnées (COMMISSION_VALIDEE, PAIEMENT_DEMANDE, PAYE) − retraits versés − retraits en attente.
 *   Une demande de retrait ne peut jamais dépasser ce solde.
 * - QR code / lien public : chaque ambassadeur validé a SON lien `${origin}/ambassadeurs?amb=<MATRICULE>` (ancien format /?tab=ambassadeur&amb= accepté).
 *   La page publique vérifie le matricule (GET /api/ambassadors/verify/:code) et, s'il est actif, mémorise le parrain
 *   dans sessionStorage (clé AMBASSADOR_REFERRER_STORAGE_KEY) pour l'attribution des demandes de devis suivantes.
 */
import type { EndpointError, EndpointSpec } from "../endpoints";

/* ================================================================== */
/* Types du domaine                                                    */
/* ================================================================== */

/**
 * Parrainage : clé sessionStorage écrite par la page publique quand un visiteur arrive par le lien / QR code
 * d'un ambassadeur ACTIF (matricule vérifié). Valeur JSON : `AmbassadorReferrer`.
 * Le domaine « devis » (a) la lit pour joindre `referrerCode` à POST /api/quotes/submit
 * (voir `readAmbassadorReferrer()` dans services/api/endpoints/ambassadors.ts).
 */
export const AMBASSADOR_REFERRER_STORAGE_KEY = "sat_referrer";

export interface AmbassadorReferrer {
  /** Matricule vérifié, ex. "SAT-AMB-0007". */
  code: string;
  /** Date ISO de l'arrivée par le lien / QR code. */
  at: string;
}

/** Paramètre d'URL portant le matricule dans le lien public. */
export const AMBASSADOR_LINK_PARAM = "amb";

/** Lien public de vérification + parrainage encodé dans le QR code d'un ambassadeur. */
export function buildAmbassadorLink(origin: string, matricule: string): string {
  return `${origin.replace(/\/$/, "")}/ambassadeurs?${AMBASSADOR_LINK_PARAM}=${encodeURIComponent(matricule)}`;
}

/** Statut d'une candidature / d'un ambassadeur. SUSPENDU = matricule désactivé (carte et QR refusés à la vérification). */
export type AmbassadorApplicationStatus = "EN_ATTENTE" | "VALIDE" | "REFUSE" | "COMPLEMENT_DEMANDE" | "SUSPENDU";

/** Fiche de l'ambassadeur connecté (GET /api/ambassadors/me). */
export interface AmbassadorMeDTO {
  applicationId: string;
  ambassadorCode: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  photoUrl: string | null;
  tier: string | null;
  commissionRatePercent: number | null;
  status: "VALIDE";
  validatedAt: string | null;
}

/** Carte publique de vérification : JAMAIS de téléphone ni d'email. */
export interface AmbassadorPublicCardDTO {
  matricule: string;
  fullName: string;
  initials: string;
  photoUrl: string | null;
  city: string;
  active: boolean;
  status: "ACTIF" | "INACTIF";
  /** Ambassadeur depuis (date de validation, ISO). */
  memberSince: string | null;
}

export interface AmbassadorCommissionSummaryDTO {
  /** Commissions acquises (validées, retrait demandé ou payées). */
  totalEarnedFCFA: number;
  /** Commissions en attente du paiement du client (projet signé, acompte non encaissé). */
  pendingFCFA: number;
  /** Retraits déjà versés (référence de transaction enregistrée). */
  paidFCFA: number;
  /** Retraits demandés, en attente de versement. */
  requestedFCFA: number;
  /** Solde que l'ambassadeur peut encore demander. */
  availableForWithdrawalFCFA: number;
}

export interface AmbassadorLeaderboardRowDTO {
  rank: number;
  code: string;
  name: string;
  city: string;
  prospectsCount: number;
  projectsCount: number;
  commissionsEarnedFCFA: number;
  badge: string;
}

export interface AmbassadorStatsDTO {
  totalAmbassadors: number;
  suspendedAmbassadors: number;
  pendingApplications: number;
  totalProspects: number;
  signedDeals: number;
  totalPipelineFCFA: number;
  totalCommissionsFCFA: number;
  totalPaidOutFCFA: number;
  pendingPayoutsCount: number;
  pendingPayoutsAmountFCFA: number;
}

/** Corps 409 d'une déclaration de prospect déjà enregistré (règle du premier déclarant). */
export interface AmbassadorProspectConflictDTO {
  conflict: true;
  existingProspectCode: string;
  registeredAt: string;
  /** "Vous-même" | "Un autre ambassadeur du réseau" (l'admin reçoit le nom). */
  registeredByAmbassador: string;
}

/* ================================================================== */
/* Endpoints                                                           */
/* ================================================================== */

const OWNER = "e-ambassadeurs" as const;
const E401: EndpointError = { status: 401, when: "Pas de session valide" };
const E403_ADMIN: EndpointError = {
  status: 403,
  when: "Réservé à l'administration, ou jeton « Voir comme » (écriture)",
};
const E403_AMB: EndpointError = {
  status: 403,
  when: "Compte sans candidature d'ambassadeur VALIDE rattachée, ou jeton « Voir comme » (écriture)",
};
const SCOPE =
  "Session + candidature VALIDE rattachée au compte (l'admin passe toujours). Le matricule est celui de la session.";

export const AMBASSADORS_ENDPOINTS: EndpointSpec[] = [
  {
    id: "ambassadors.apply",
    method: "POST",
    path: "/api/ambassadors/apply",
    auth: "public",
    request:
      "ambassadorApplySchema : { fullName (lettres/espaces/'/-, 2–80), email (≤160), phone (8–15 chiffres, + facultatif), country (2–60), city (2–80), profession (2–120), experience (10–3000), skills?: ≤15 × 1–40 car., contactDomains: 1–12 × ≤60, socialNetworks?: Record<≤20, ≤300>, motivation (20–3000), cvUrl? / linkedinUrl? / portfolioUrl? / githubUrl? / avatarUrl? (https://, ≤500) } — textes sans HTML/script ni séquence SQL, caractères de contrôle retirés",
    response: "{ application: AmbassadorApplicationDTO (status EN_ATTENTE, sans matricule), message }",
    errors: [
      { status: 400, when: "Champ invalide : corps { error, fieldErrors: { champ: message } }" },
      {
        status: 409,
        when: "Une candidature EN_ATTENTE / VALIDE / SUSPENDU existe déjà pour ce téléphone ou cet email",
      },
    ],
    notes:
      "Route ouverte. Si une session est présente, la candidature est rattachée au compte (userId). status, ambassadorCode et userId du corps sont ignorés.",
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.applications.list",
    method: "GET",
    path: "/api/ambassadors/applications",
    auth: ["ADMIN"],
    response:
      "{ applications: AmbassadorApplicationDTO[] } (plus récentes d'abord ; inclut validatedAt et le matricule des validées)",
    errors: [E401, E403_ADMIN],
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.applications.status",
    method: "POST",
    path: "/api/ambassadors/applications/:id/status",
    auth: ["ADMIN"],
    request:
      "applicationDecisionSchema : { status: 'VALIDE' | 'REFUSE' | 'COMPLEMENT_DEMANDE' | 'SUSPENDU', ambassadorCode? (A-Z 0-9 -, 4–24, majuscules), tier?: BRONZE|SILVER|GOLD|ELITE, commissionRatePercent? (entier 1–100), feedbackNotes? (≤1000 ; ≥5 obligatoire pour REFUSE / SUSPENDU) }",
    response: "{ application: AmbassadorApplicationDTO, message }",
    errors: [
      {
        status: 400,
        when: "Statut inconnu, matricule mal formé (lettres, chiffres, tirets ; 4–24), taux hors 1–100, motif de refus/suspension manquant",
      },
      E401,
      E403_ADMIN,
      { status: 404, when: "Candidature introuvable" },
      {
        status: 409,
        when: "Matricule déjà attribué à un autre ambassadeur, ou transition interdite (ex. refuser un ambassadeur validé : utiliser SUSPENDU)",
      },
    ],
    notes:
      "VALIDE : attribue le matricule (fourni, sinon le suivant SAT-AMB-NNNN), le palier et le taux ; rattache le compte par téléphone puis email ; une réactivation (SUSPENDU → VALIDE) conserve le matricule. " +
      "SUSPENDU (depuis VALIDE) : la carte et le QR code s'affichent « inactif » à la vérification et l'espace est fermé. Journalisé (auditLog).",
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.me",
    method: "GET",
    path: "/api/ambassadors/me",
    auth: "user",
    response: "{ ambassador: AmbassadorMeDTO }",
    errors: [
      E401,
      {
        status: 404,
        when: "Pas (encore) ambassadeur validé : corps { error, applicationStatus: statut de la candidature | null }",
      },
    ],
    notes: "Lu par l'espace ambassadeur pour obtenir SON matricule (et construire son lien / QR code).",
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.directory",
    method: "GET",
    path: "/api/ambassadors/directory",
    auth: "public",
    response: "{ ambassadors: AmbassadorPublicCardDTO[] } — ambassadeurs actifs (48 au plus), les plus anciens d'abord",
    notes:
      "Page « Partenaires & écosystème » (section Nos ambassadeurs). Mêmes champs publics que la carte vérifiée : jamais téléphone ni e-mail.",
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.verify",
    method: "GET",
    path: "/api/ambassadors/verify/:code",
    auth: "public",
    request: "matricule (matriculeSchema : A-Z 0-9 -, 4–24, insensible à la casse ; formulaire ambassadorVerifySchema)",
    response:
      "{ ambassador: AmbassadorPublicCardDTO } — nom, initiales/photo, ville, matricule, actif ; jamais téléphone ni email",
    errors: [{ status: 404, when: "Aucun ambassadeur pour ce matricule (« Ambassadeur introuvable »)" }],
    notes:
      "Anti-fraude : ouvert par le QR code / lien `/ambassadeurs?amb=<MATRICULE>` (ancien format /?tab=ambassadeur&amb= accepté). Matricule insensible à la casse. " +
      "Un ambassadeur suspendu renvoie 200 avec active=false (carte « inactif »). Le frontend ne mémorise le parrain (sessionStorage « sat_referrer ») que si active=true.",
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.prospects.mine",
    method: "GET",
    path: "/api/ambassadors/prospects/:ambassadorCode",
    auth: "user",
    response: "{ prospects: AmbassadorProspectDTO[] }",
    errors: [E401, E403_AMB, { status: 403, when: "Matricule de l'URL différent de celui de la session (non admin)" }],
    notes: `${SCOPE} Admin : filtre par matricule.`,
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.prospects.list",
    method: "GET",
    path: "/api/ambassadors/prospects",
    auth: ["ADMIN"],
    request: "query ?ambassadorCode= (facultatif)",
    response: "{ prospects: AmbassadorProspectDTO[] }",
    errors: [E401, E403_ADMIN],
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.prospects.create",
    method: "POST",
    path: "/api/ambassadors/prospects",
    auth: "user",
    request:
      "prospectCreateSchema : { companyName (2–120), contactName (nom, 2–80), phone (sénégalais 70/71/75/76/77/78/33 + 7 chiffres), email?, sector (2–60), city (2–80), clientNeed (5–2000), estimatedBudgetFCFA? (entier 0–5 Md), source? (2–60), notes? (≤2000) } ; admin : adminProspectCreateSchema = + ambassadorCode (matricule d'un ambassadeur VALIDE)",
    response: "{ prospect: AmbassadorProspectDTO (status NOUVEAU, id SAT-P-…), message }",
    errors: [
      { status: 400, when: "Champs invalides ; admin sans ambassadorCode valide" },
      E401,
      E403_AMB,
      {
        status: 409,
        when: "Prospect déjà enregistré (même téléphone ou même entreprise) : corps AmbassadorProspectConflictDTO",
      },
    ],
    notes: `${SCOPE} Le prospect est horodaté et attribué au matricule de la session (identifiants du corps ignorés pour un ambassadeur).`,
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.prospects.update",
    method: "PUT",
    path: "/api/ambassadors/prospects/:id",
    auth: "user",
    request:
      "prospectUpdateSchema (prospectCreateSchema partiel). Modifiables : contactName, phone, email, sector, city, clientNeed, estimatedBudgetFCFA, notes (companyName : admin uniquement)",
    response: "{ prospect: AmbassadorProspectDTO, message }",
    errors: [
      E401,
      E403_AMB,
      { status: 403, when: "Prospect d'un autre ambassadeur" },
      { status: 404, when: "Prospect introuvable" },
      { status: 400, when: "Valeur invalide" },
    ],
    notes: `${SCOPE} Statut, matricule et montants signés ne sont jamais modifiables par cette route.`,
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.prospects.delete",
    method: "DELETE",
    path: "/api/ambassadors/prospects/:id",
    auth: "user",
    response: "{ message }",
    errors: [
      E401,
      E403_AMB,
      { status: 403, when: "Prospect d'un autre ambassadeur" },
      { status: 404, when: "Prospect introuvable" },
      { status: 409, when: "Projet signé ou payé (commission liée) : suppression refusée" },
    ],
    notes: SCOPE,
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.prospects.status",
    method: "PUT",
    path: "/api/ambassadors/prospects/:id/status",
    auth: "user",
    request:
      "prospectStatusSchema : { status: NOUVEAU|CONTACTE|PROPOSITION_ENVOYEE|NEGOCIATION|PROJET_SIGNE|PAYE|PERDU, signedAmountFCFA? (entier ≥1), commissionRatePercent? (entier 1–100) } (montant/taux : admin, formulaire signDealSchema)",
    response: "{ prospect: AmbassadorProspectDTO, commission?: AmbassadorCommissionDTO, message }",
    errors: [
      { status: 400, when: "Statut inconnu, montant/taux invalide" },
      E401,
      E403_AMB,
      {
        status: 403,
        when: "Prospect d'un autre ambassadeur ; PROJET_SIGNE / PAYE demandé par un non-admin ; prospect déjà signé/payé modifié par un non-admin",
      },
      { status: 404, when: "Prospect introuvable" },
    ],
    notes:
      "Ambassadeur : ses prospects, étapes commerciales uniquement. Admin : PROJET_SIGNE crée (ou met à jour) la commission du prospect en EN_ATTENTE_PAIEMENT_CLIENT " +
      "(montant = signedAmountFCFA sinon budget estimé ; taux = commissionRatePercent sinon celui de l'ambassadeur) ; PAYE la passe en COMMISSION_VALIDEE ; PERDU l'annule (ANNULEE).",
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.commissions.mine",
    method: "GET",
    path: "/api/ambassadors/commissions/:ambassadorCode",
    auth: "user",
    response:
      "{ commissions: AmbassadorCommissionDTO[], payouts: AmbassadorPayoutDTO[], summary: AmbassadorCommissionSummaryDTO }",
    errors: [E401, E403_AMB, { status: 403, when: "Matricule de l'URL différent de celui de la session (non admin)" }],
    notes: `${SCOPE} Inclut l'historique de SES retraits.`,
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.commissions.list",
    method: "GET",
    path: "/api/ambassadors/commissions",
    auth: ["ADMIN"],
    response: "{ commissions: AmbassadorCommissionDTO[] }",
    errors: [E401, E403_ADMIN],
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.payouts.request",
    method: "POST",
    path: "/api/ambassadors/payouts/request",
    auth: "user",
    request:
      "payoutRequestSchema : { amountFCFA (entier 5 000–100 M), payoutMethod: 'WAVE' | 'ORANGE_MONEY' | 'VIREMENT', payoutPhone (numéro sénégalais pour WAVE/OM ; IBAN/RIB 10–40 lettres/chiffres pour VIREMENT) }",
    response: "{ payout: AmbassadorPayoutDTO (EN_ATTENTE), summary: AmbassadorCommissionSummaryDTO, message }",
    errors: [
      {
        status: 400,
        when: "Montant invalide, inférieur à 5 000 FCFA ou SUPÉRIEUR au solde disponible ; moyen ou numéro invalide",
      },
      E401,
      E403_AMB,
    ],
    notes: `${SCOPE} Plafond : solde disponible (commissions acquises − retraits versés − retraits en attente).`,
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.payouts.list",
    method: "GET",
    path: "/api/ambassadors/payouts",
    auth: ["ADMIN"],
    response: "{ payouts: AmbassadorPayoutDTO[] }",
    errors: [E401, E403_ADMIN],
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.payouts.process",
    method: "POST",
    path: "/api/ambassadors/payouts/:id/process",
    auth: ["ADMIN"],
    request:
      "payoutProcessSchema : { decision?: 'PAYE' (défaut) | 'REJETE', transactionRef (obligatoire si PAYE : 4–60, lettres/chiffres . _ / -, unique), notes? (≤1000 ; ≥5 obligatoire si REJETE) }",
    response: "{ payout: AmbassadorPayoutDTO, message }",
    errors: [
      { status: 400, when: "Référence de transaction manquante (PAYE) ou motif manquant (REJETE)" },
      E401,
      E403_ADMIN,
      { status: 404, when: "Demande de retrait introuvable" },
      { status: 409, when: "Demande déjà traitée, ou référence de transaction déjà utilisée pour un autre versement" },
    ],
    notes:
      "La plateforme n'envoie pas l'argent : l'admin enregistre la référence du versement effectué. Un rejet libère le montant dans le solde. Journalisé.",
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.leaderboard",
    method: "GET",
    path: "/api/ambassadors/leaderboard",
    auth: "user",
    response: "{ leaderboard: AmbassadorLeaderboardRowDTO[] } — ambassadeurs ACTIFS uniquement, sans coordonnées",
    errors: [E401, E403_AMB],
    notes: "Classement par commissions acquises puis projets signés.",
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.stats",
    method: "GET",
    path: "/api/ambassadors/stats",
    auth: ["ADMIN"],
    response: "{ stats: AmbassadorStatsDTO }",
    errors: [E401, E403_ADMIN],
    status: "done",
    owner: OWNER,
  },
];
