/**
 * Partenaires (contrat : contract/domains/quotes.ts). Réponses passées par ../mappers/partners.ts.
 * Un partenaire est un compte relié à une fiche partenaire : il ne voit que SES projets, statistiques et retraits.
 */
import type { PartnerApplyInput, PartnerDTO, PartnerPayoutRequestInput } from "../contract/domains/quotes";
import type { PartnerProjectCreateInput, PartnerProjectStatusInput } from "../contract/domains/partenaires-v1";
import { request } from "../transport";
import type { ApiResult } from "../transport/types";
import { f, mapped, shape } from "../mappers/core";
import { toPartner, toPartnerPayout, toPartnerProject, toPartnerPublicCard, toPartnerStats } from "../mappers/partners";

const enc = encodeURIComponent;

/** Corps d'erreur : erreurs par champ (400), gardées telles quelles par `mapped`. */
export interface PartnerErrorBody {
  fieldErrors?: Record<string, string>;
}

/** En cas d'échec, `data` garde le corps d'erreur du serveur : le type l'annonce aux formulaires. */
const withErrors = <T>(call: Promise<ApiResult<T>>) => call as Promise<ApiResult<T & PartnerErrorBody>>;

const onePartner = shape({ partner: f.obj(toPartner) });
const oneProject = shape({ project: f.obj(toPartnerProject) });

export const partnersApi = {
  /** POST /api/partners/apply — public. */
  apply(input: PartnerApplyInput) {
    return withErrors(mapped(request("POST", "/api/partners/apply", { body: input }), shape({ partnerId: f.str() })));
  },
  /** GET /api/partners/verify/:partnerId — public (QR code du badge). */
  verify(partnerId: string) {
    return mapped(
      request("GET", `/api/partners/verify/${enc(partnerId)}`),
      shape({ partner: f.obj(toPartnerPublicCard) }),
    );
  },
  /** GET /api/partners/directory — annuaire public des partenaires validés. */
  directory() {
    return mapped(request("GET", "/api/partners/directory"), shape({ partners: f.list(toPartnerPublicCard) }));
  },
  me() {
    return mapped(request("GET", "/api/partners/me"), onePartner);
  },
  /** `partnerId` : admin uniquement. */
  projects(partnerId?: string) {
    return mapped(
      request("GET", "/api/partners/projects", { query: { partnerId } }),
      shape({ projects: f.list(toPartnerProject) }),
    );
  },
  stats(partnerId?: string) {
    return mapped(
      request("GET", "/api/partners/stats", { query: { partnerId } }),
      shape({ stats: f.obj(toPartnerStats) }),
    );
  },
  payouts(partnerId?: string) {
    return mapped(
      request("GET", "/api/partners/payouts", { query: { partnerId } }),
      shape({ payouts: f.list(toPartnerPayout) }),
    );
  },
  requestPayout(input: PartnerPayoutRequestInput) {
    return withErrors(
      mapped(
        request("POST", "/api/partners/payouts/request", { body: input }),
        shape({ payout: f.obj(toPartnerPayout) }),
      ),
    );
  },
  /** Admin. */
  list() {
    return mapped(request("GET", "/api/partners"), shape({ partners: f.list(toPartner) }));
  },
  /** Admin. */
  setStatus(id: string, status: PartnerDTO["status"]) {
    return mapped(request("PUT", `/api/partners/${enc(id)}/status`, { body: { status } }), onePartner);
  },
  moveToTrash(id: string, confirmationPin: string) {
    return mapped(
      request("POST", `/api/admin/partners/${enc(id)}/trash`, { body: { confirmationPin } }),
      shape({ deleted: f.bool() }),
    );
  },
  /** Admin : enregistre un projet apporté par un partenaire VALIDE (commission absente = barème). */
  createProject(input: PartnerProjectCreateInput) {
    return withErrors(mapped(request("POST", "/api/v1/partenaires/admin/projets", { body: input }), oneProject));
  },
  /** Admin : EN_COURS → LIVRE → PAYE (PAYE rend la commission acquise). */
  setProjectStatus(projectId: string, status: PartnerProjectStatusInput["status"]) {
    return mapped(
      request("PUT", `/api/v1/partenaires/admin/projets/${enc(projectId)}/statut`, { body: { status } }),
      oneProject,
    );
  },
};
