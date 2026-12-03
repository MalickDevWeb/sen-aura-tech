/**
 * Programme Ambassadeurs — fonctions typées (contrat : contract/domains/ambassadors.ts).
 * Les features n'appellent que ces fonctions (jamais `fetch` / `authFetch`).
 * Inclut le parrainage (sessionStorage « sat_referrer ») lisible par le domaine « devis ».
 */
import type {
  AmbassadorApplicationDTO,
  AmbassadorCommissionDTO,
  AmbassadorPayoutDTO,
  AmbassadorProspectDTO,
} from "../contract/types";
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

type WithMessage<T> = T & { message?: string } & AmbassadorErrorBody;
const enc = encodeURIComponent;

export const ambassadorsApi = {
  /* Candidature (public) */
  apply(body: AmbassadorApplyInput) {
    return request<WithMessage<{ application: AmbassadorApplicationDTO }>>("POST", "/api/ambassadors/apply", { body });
  },

  /* Espace ambassadeur */
  me() {
    return request<WithMessage<{ ambassador: AmbassadorMeDTO }>>("GET", "/api/ambassadors/me");
  },
  myProspects(code: string) {
    return request<{ prospects: AmbassadorProspectDTO[] }>("GET", `/api/ambassadors/prospects/${enc(code)}`);
  },
  myCommissions(code: string) {
    return request<{
      commissions: AmbassadorCommissionDTO[];
      payouts: AmbassadorPayoutDTO[];
      summary: AmbassadorCommissionSummaryDTO;
    }>("GET", `/api/ambassadors/commissions/${enc(code)}`);
  },
  leaderboard() {
    return request<{ leaderboard: AmbassadorLeaderboardRowDTO[] }>("GET", "/api/ambassadors/leaderboard");
  },
  createProspect(body: ProspectCreateInput | AdminProspectCreateInput) {
    return request<WithMessage<{ prospect: AmbassadorProspectDTO }>>("POST", "/api/ambassadors/prospects", { body });
  },
  updateProspect(id: string, body: ProspectUpdateInput) {
    return request<WithMessage<{ prospect: AmbassadorProspectDTO }>>("PUT", `/api/ambassadors/prospects/${enc(id)}`, {
      body,
    });
  },
  deleteProspect(id: string) {
    return request<WithMessage<object>>("DELETE", `/api/ambassadors/prospects/${enc(id)}`);
  },
  setProspectStatus(id: string, body: ProspectStatusInput) {
    return request<WithMessage<{ prospect: AmbassadorProspectDTO; commission?: AmbassadorCommissionDTO }>>(
      "PUT",
      `/api/ambassadors/prospects/${enc(id)}/status`,
      { body },
    );
  },
  requestPayout(body: PayoutRequestInput) {
    return request<WithMessage<{ payout: AmbassadorPayoutDTO; summary: AmbassadorCommissionSummaryDTO }>>(
      "POST",
      "/api/ambassadors/payouts/request",
      { body },
    );
  },

  /* Vérification publique (QR code) */
  /** Ambassadeurs actifs (page Partenaires & écosystème) — public. */
  directory() {
    return request<{ ambassadors: AmbassadorPublicCardDTO[] }>("GET", "/api/ambassadors/directory");
  },
  verify(code: string) {
    return request<WithMessage<{ ambassador: AmbassadorPublicCardDTO }>>("GET", `/api/ambassadors/verify/${enc(code)}`);
  },

  /* Administration */
  applications() {
    return request<{ applications: AmbassadorApplicationDTO[] }>("GET", "/api/ambassadors/applications");
  },
  decideApplication(id: string, body: ApplicationDecisionInput) {
    return request<WithMessage<{ application: AmbassadorApplicationDTO }>>(
      "POST",
      `/api/ambassadors/applications/${enc(id)}/status`,
      { body },
    );
  },
  allProspects(ambassadorCode?: string) {
    return request<{ prospects: AmbassadorProspectDTO[] }>("GET", "/api/ambassadors/prospects", {
      query: { ambassadorCode },
    });
  },
  allCommissions() {
    return request<{ commissions: AmbassadorCommissionDTO[] }>("GET", "/api/ambassadors/commissions");
  },
  allPayouts() {
    return request<{ payouts: AmbassadorPayoutDTO[] }>("GET", "/api/ambassadors/payouts");
  },
  processPayout(id: string, body: PayoutProcessInput) {
    return request<WithMessage<{ payout: AmbassadorPayoutDTO }>>(
      "POST",
      `/api/ambassadors/payouts/${enc(id)}/process`,
      { body },
    );
  },
  stats() {
    return request<{ stats: AmbassadorStatsDTO }>("GET", "/api/ambassadors/stats");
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
