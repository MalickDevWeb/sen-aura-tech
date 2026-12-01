/**
 * Partenaires (contrat : contract/domains/quotes.ts).
 * Un partenaire est un compte relié à une fiche partenaire : il ne voit que SES projets, statistiques et retraits.
 */
import type {
  PartnerApplyInput,
  PartnerDTO,
  PartnerPayoutDTO,
  PartnerPayoutRequestInput,
  PartnerProjectDTO,
  PartnerPublicCardDTO,
  PartnerStatsDTO,
} from "../contract/domains/quotes";
import { request } from "../transport";

const enc = encodeURIComponent;

export const partnersApi = {
  /** POST /api/partners/apply — public. */
  apply(input: PartnerApplyInput) {
    return request<{ partnerId: string }>("POST", "/api/partners/apply", { body: input });
  },
  /** GET /api/partners/verify/:partnerId — public (QR code du badge). */
  verify(partnerId: string) {
    return request<{ partner: PartnerPublicCardDTO }>("GET", `/api/partners/verify/${enc(partnerId)}`);
  },
  me() {
    return request<{ partner: PartnerDTO }>("GET", "/api/partners/me");
  },
  /** `partnerId` : admin uniquement. */
  projects(partnerId?: string) {
    return request<{ projects: PartnerProjectDTO[] }>("GET", "/api/partners/projects", { query: { partnerId } });
  },
  stats(partnerId?: string) {
    return request<{ stats: PartnerStatsDTO }>("GET", "/api/partners/stats", { query: { partnerId } });
  },
  payouts(partnerId?: string) {
    return request<{ payouts: PartnerPayoutDTO[] }>("GET", "/api/partners/payouts", { query: { partnerId } });
  },
  requestPayout(input: PartnerPayoutRequestInput) {
    return request<{ payout: PartnerPayoutDTO }>("POST", "/api/partners/payouts/request", { body: input });
  },
  /** Admin. */
  list() {
    return request<{ partners: PartnerDTO[] }>("GET", "/api/partners");
  },
  /** Admin. */
  setStatus(id: string, status: PartnerDTO["status"]) {
    return request<{ partner: PartnerDTO }>("PUT", `/api/partners/${enc(id)}/status`, { body: { status } });
  },
};
