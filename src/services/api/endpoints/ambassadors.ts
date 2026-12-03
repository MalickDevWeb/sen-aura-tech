/**
 * Programme Ambassadeurs — fonctions typées (contrat : contract/domains/ambassadors.ts).
 * Les features n'appellent que ces fonctions (jamais `fetch` / `authFetch`). Réponses passées par ../mappers/ambassadors.ts.
 * Inclut le parrainage (sessionStorage « sat_referrer ») lisible par le domaine « devis ».
 */
import {
  AMBASSADOR_REFERRER_STORAGE_KEY,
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
  deleteProspect(id: string) {
    return withMessage(request("DELETE", `/api/ambassadors/prospects/${enc(id)}`), {});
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

/** Mémorise le parrain (matricule VÉRIFIÉ et actif) pour les demandes de devis de la session. */
export function rememberAmbassadorReferrer(code: string): void {
  try {
    const value: AmbassadorReferrer = { code, at: new Date().toISOString() };
    window.sessionStorage.setItem(AMBASSADOR_REFERRER_STORAGE_KEY, JSON.stringify(value));
  } catch {
    // stockage indisponible (navigation privée) : pas d'attribution
  }
}

/** Parrain mémorisé (ou null). À joindre par le domaine « devis » : `referrerCode: readAmbassadorReferrer()?.code`. */
export function readAmbassadorReferrer(): AmbassadorReferrer | null {
  try {
    const raw = window.sessionStorage.getItem(AMBASSADOR_REFERRER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AmbassadorReferrer>;
    return typeof parsed?.code === "string" && /^[A-Z0-9-]{4,24}$/.test(parsed.code)
      ? { code: parsed.code, at: String(parsed.at || "") }
      : null;
  } catch {
    return null;
  }
}

export function clearAmbassadorReferrer(): void {
  try {
    window.sessionStorage.removeItem(AMBASSADOR_REFERRER_STORAGE_KEY);
  } catch {
    // ignoré
  }
}
