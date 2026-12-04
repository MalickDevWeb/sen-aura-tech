/** Contrat API, domaine e : commissions, retraits, classement et statistiques. */
import type { EndpointSpec } from "../../endpoints";
import { E401, E403_ADMIN, E403_AMB, OWNER, SCOPE } from "./endpoint-common";

export const AMBASSADORS_EARNINGS_ENDPOINTS: EndpointSpec[] = [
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
      { status: 409, when: "Portefeuille modifié en même temps (« Votre solde vient de changer. Réessayez. »)" },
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
      { status: 409, when: "Demande pas encore reçue par paiements (DemandeNonTransmise)" },
    ],
    notes:
      "Façade de TraiterReversement (paiements) : une seule décision possible par demande, quelle que soit la route. La plateforme n'envoie pas l'argent : l'admin enregistre la référence du versement effectué. Un rejet libère le montant dans le solde. Journalisé.",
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
