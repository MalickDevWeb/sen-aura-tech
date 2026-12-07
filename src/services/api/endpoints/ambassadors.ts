/**
 * Programme Ambassadeurs — fonctions typées (contrat : contract/domains/ambassadors.ts).
 * Les features n'appellent que ces fonctions (jamais `fetch` / `authFetch`). Réponses passées par ../mappers/ambassadors.ts.
 * Inclut le parrainage (stockage « sat_referrer », 30 jours, via @/shared/storage) joint aux inscriptions, commandes et devis.
 */
import {
  buildAmbassadorLink,
  type AmbassadorCommissionSummaryDTO,
  type AmbassadorLeaderboardRowDTO,
  type AmbassadorMeDTO,
  type AmbassadorPublicCardDTO,
  type AmbassadorReferrer,
  type AmbassadorStatsDTO,
} from "../contract/domains/ambassadors";
import type {
  AdminProspectCreateInput,
  AmbassadorApplyInput,
  AmbassadorComplementInput,
  ApplicationDecisionInput,
  PayoutProcessInput,
  PayoutRequestInput,
  ProspectCreateInput,
  ProspectStatusInput,
  ProspectUpdateInput,
} from "../contract/domains/ambassadors.schemas";
import { request } from "../transport";
import type { ApiResult } from "../transport/types";
import { f, mapped, shape, type Field } from "../mappers/core";
import {
  toAmbassadorApplication,
  toAmbassadorCommission,
  toAmbassadorCommissionSummary,
  toAmbassadorLeaderboardRow,
  toAmbassadorMe,
  toAmbassadorPayout,
  toAmbassadorProspect,
  toAmbassadorPublicCard,
  toAmbassadorStats,
} from "../mappers/ambassadors";

export type {
  AmbassadorCommissionSummaryDTO,
  AmbassadorLeaderboardRowDTO,
  AmbassadorMeDTO,
  AmbassadorPublicCardDTO,
  AmbassadorReferrer,
  AmbassadorStatsDTO,
};

/** Corps d'erreur enrichi : erreurs par champ (400) ou conflit de prospect (409). */
export interface AmbassadorErrorBody {
  error?: string;
  fieldErrors?: Record<string, string>;
  conflict?: boolean;
  existingProspectCode?: string;
  registeredAt?: string;
  registeredByAmbassador?: string;
  applicationStatus?: string | null;
}

const enc = encodeURIComponent;

/**
 * Réponse mappée + message de confirmation du serveur. En cas d'échec, `data` garde le corps d'erreur
 * tel quel (fieldErrors, conflit de prospect, statut de candidature) : le type l'annonce aux écrans.
 */
function withMessage<S extends Record<string, Field<any>>>(call: Promise<ApiResult<unknown>>, spec: S) {
  type Body = ReturnType<ReturnType<typeof shape<S & { message: Field<string | undefined> }>>>;
  return mapped(call, shape({ ...spec, message: f.optStr() })) as Promise<ApiResult<Body & AmbassadorErrorBody>>;
}

export const ambassadorsApi = {
  /* Candidature (public) */
  apply(body: AmbassadorApplyInput) {
    return withMessage(request("POST", "/api/ambassadors/apply", { body }), {
      application: f.obj(toAmbassadorApplication),
    });
  },

  /** Le candidat répond au complément demandé (COMPLEMENT_DEMANDE → EN_ATTENTE). */
  sendComplement(body: AmbassadorComplementInput) {
    return withMessage(request("POST", "/api/v1/ambassadeurs/moi/candidature/complement", { body }), {
      application: f.obj(toAmbassadorApplication),
    });
  },

  /* Espace ambassadeur */
  me() {
    return withMessage(request("GET", "/api/ambassadors/me"), { ambassador: f.obj(toAmbassadorMe) });
  },
  myProspects(code: string) {
    return mapped(
      request("GET", `/api/ambassadors/prospects/${enc(code)}`),
      shape({ prospects: f.list(toAmbassadorProspect) }),
    );
  },
  myCommissions(code: string) {
    return mapped(
      request("GET", `/api/ambassadors/commissions/${enc(code)}`),
      shape({
        commissions: f.list(toAmbassadorCommission),
        payouts: f.list(toAmbassadorPayout),
        summary: f.obj(toAmbassadorCommissionSummary),
      }),
    );
  },
  leaderboard() {
    return mapped(
      request("GET", "/api/ambassadors/leaderboard"),
      shape({ leaderboard: f.list(toAmbassadorLeaderboardRow) }),
    );
  },
  createProspect(body: ProspectCreateInput | AdminProspectCreateInput) {
    return withMessage(request("POST", "/api/ambassadors/prospects", { body }), {
      prospect: f.obj(toAmbassadorProspect),
    });
  },
  updateProspect(id: string, body: ProspectUpdateInput) {
    return withMessage(request("PUT", `/api/ambassadors/prospects/${enc(id)}`, { body }), {
      prospect: f.obj(toAmbassadorProspect),
    });
  },
  deleteProspect(id: string, confirmationPin?: string) {
    return withMessage(
      request("DELETE", `/api/ambassadors/prospects/${enc(id)}`, { body: confirmationPin ? { confirmationPin } : {} }),
      {},
    );
  },
  deleteApplication(id: string, confirmationPin: string) {
    return withMessage(
      request("DELETE", `/api/ambassadors/applications/${enc(id)}`, { body: { confirmationPin } }),
      {},
    );
  },
  setProspectStatus(id: string, body: ProspectStatusInput) {
    return withMessage(request("PUT", `/api/ambassadors/prospects/${enc(id)}/status`, { body }), {
      prospect: f.obj(toAmbassadorProspect),
      commission: f.optObj(toAmbassadorCommission),
    });
  },
  requestPayout(body: PayoutRequestInput) {
    return withMessage(request("POST", "/api/ambassadors/payouts/request", { body }), {
      payout: f.obj(toAmbassadorPayout),
      summary: f.obj(toAmbassadorCommissionSummary),
    });
  },

  /* Vérification publique (QR code) */
  /** Ambassadeurs actifs (page Partenaires & écosystème) — public. */
  directory() {
    return mapped(request("GET", "/api/ambassadors/directory"), shape({ ambassadors: f.list(toAmbassadorPublicCard) }));
  },
  verify(code: string) {
    return withMessage(request("GET", `/api/ambassadors/verify/${enc(code)}`), {
      ambassador: f.obj(toAmbassadorPublicCard),
    });
  },

  /* Administration */
  applications() {
    return mapped(
      request("GET", "/api/ambassadors/applications"),
      shape({ applications: f.list(toAmbassadorApplication) }),
    );
  },
  decideApplication(id: string, body: ApplicationDecisionInput) {
    return withMessage(request("POST", `/api/ambassadors/applications/${enc(id)}/status`, { body }), {
      application: f.obj(toAmbassadorApplication),
    });
  },
  allProspects(ambassadorCode?: string) {
    return mapped(
      request("GET", "/api/ambassadors/prospects", { query: { ambassadorCode } }),
      shape({ prospects: f.list(toAmbassadorProspect) }),
    );
  },
  allCommissions() {
    return mapped(
      request("GET", "/api/ambassadors/commissions"),
      shape({ commissions: f.list(toAmbassadorCommission) }),
    );
  },
  allPayouts() {
    return mapped(request("GET", "/api/ambassadors/payouts"), shape({ payouts: f.list(toAmbassadorPayout) }));
  },
  processPayout(id: string, body: PayoutProcessInput) {
    return withMessage(request("POST", `/api/ambassadors/payouts/${enc(id)}/process`, { body }), {
      payout: f.obj(toAmbassadorPayout),
    });
  },
  stats() {
    return mapped(request("GET", "/api/ambassadors/stats"), shape({ stats: f.obj(toAmbassadorStats) }));
  },
};

/* ------------------------------------------------------------------ */
/* Lien / QR code et parrainage                                        */
/* ------------------------------------------------------------------ */

/** Lien public de vérification + parrainage d'un ambassadeur, sur le domaine courant. */
export function ambassadorLink(matricule: string): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "https://www.senauratech.com";
  return buildAmbassadorLink(origin, matricule);
}

// Parrainage mémorisé (lien ?amb=) : ./referral.ts
export {
  captureReferrerFromUrl,
  clearAmbassadorReferrer,
  readAmbassadorReferrer,
  rememberAmbassadorReferrer,
} from "./referral";
