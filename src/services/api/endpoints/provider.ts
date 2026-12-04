/**
 * Espace prestataire — fonctions typées (domaine d). Contrat : contract/domains/workspace.ts.
 * Les corps sont validés avec les schémas du contrat côté formulaire, puis revalidés par le serveur.
 * Réponses passées par ../mappers/workspace.ts (réservations : ../mappers/shop.ts).
 */
import type {
  PortfolioInput,
  ProBookingStatusInput,
  ProMissionStatusInput,
  ProPayoutInput,
  ProProfileUpdateInput,
} from "../contract/domains/workspace";
import type { MissionPublishData } from "../contract/domains/prestations-v1";
import type { CancelReasonInput } from "../contract/domains/cancel-reason";
import { request } from "../transport";
import { f, mapped, shape } from "../mappers/core";
import { toBooking, toMarketplaceBooking } from "../mappers/shop";
import { toPortfolioItem, toProEarnings, toProPayout, toProProfile, toProStats } from "../mappers/workspace";
import { toMission } from "../mappers/prestations";

const id = (v: string) => encodeURIComponent(v);

const oneProfile = shape({ profile: f.obj(toProProfile) });
/** Mission (contrat v1) : les champs admin (prix client, règlement, annulation) restent absents pour le prestataire. */
const oneMission = shape({ mission: f.obj(toMission) });
const onePortfolioItem = shape({ portfolio: f.obj(toPortfolioItem) });

export const providerApi = {
  profile: () => mapped(request("GET", "/api/pro/profile"), oneProfile),
  /** Création ou mise à jour complète de la fiche (upsert). */
  saveProfile: (input: ProProfileUpdateInput) =>
    mapped(request("POST", "/api/pro/profile", { body: input }), oneProfile),
  /** Mise à jour partielle (disponibilité, zones…). 404 si la fiche n'existe pas encore. */
  updateProfile: (input: ProProfileUpdateInput) =>
    mapped(request("PUT", "/api/pro/profile", { body: input }), oneProfile),

  missions: () => mapped(request("GET", "/api/pro/missions"), shape({ missions: f.list(toMission) })),
  acceptMission: (missionId: string) =>
    mapped(request("POST", `/api/pro/missions/${id(missionId)}/accept`), oneMission),
  updateMissionStatus: (missionId: string, input: ProMissionStatusInput) =>
    mapped(request("PUT", `/api/pro/missions/${id(missionId)}/status`, { body: input }), oneMission),
  /** Admin : publie une mission (ouverte à une spécialité, ou adressée à une fiche). 201 { mission }. */
  publishMission: (input: MissionPublishData) =>
    mapped(request("POST", "/api/v1/prestations/admin/missions", { body: input }), oneMission),
  /** Admin : annule une mission DISPONIBLE ou ACCEPTEE (motif obligatoire). 409 si elle a commencé. */
  cancelMission: (missionId: string, input: CancelReasonInput) =>
    mapped(
      request("POST", `/api/v1/prestations/admin/missions/${id(missionId)}/annulation`, { body: input }),
      oneMission,
    ),
  /** Admin : interrompt une mission déjà partie (EN_ROUTE, SUR_SITE, TRAVAUX_EN_COURS). 409 sinon. */
  interruptMission: (missionId: string, input: CancelReasonInput) =>
    mapped(
      request("POST", `/api/v1/prestations/admin/missions/${id(missionId)}/interruption`, { body: input }),
      oneMission,
    ),

  stats: () => mapped(request("GET", "/api/pro/stats"), shape({ stats: f.obj(toProStats) })),
  earnings: () =>
    mapped(
      request("GET", "/api/pro/earnings"),
      shape({ earnings: f.obj(toProEarnings), payoutHistory: f.list(toProPayout) }),
    ),
  requestPayout: (input: ProPayoutInput) =>
    mapped(
      request("POST", "/api/pro/payouts/request", { body: input }),
      shape({ payout: f.obj(toProPayout), earnings: f.obj(toProEarnings) }),
    ),
  bookings: () => mapped(request("GET", "/api/pro/bookings"), shape({ bookings: f.list(toBooking) })),
  /** Accepter (CONFIRMEE) / refuser (ANNULEE) une réservation Marketplace, puis la faire avancer. */
  setBookingStatus: (bookingId: string, input: ProBookingStatusInput) =>
    mapped(
      request("PUT", `/api/pro/bookings/${id(bookingId)}/status`, { body: input }),
      shape({ booking: f.obj(toMarketplaceBooking) }),
    ),

  /** Sans argument : ses réalisations (masquées comprises). Avec `proId` : vue publique d'un prestataire. */
  portfolio: (proId?: string) =>
    mapped(request("GET", "/api/pro/portfolio", { query: { proId } }), shape({ portfolio: f.list(toPortfolioItem) })),
  createPortfolioItem: (input: PortfolioInput) =>
    mapped(request("POST", "/api/pro/portfolio", { body: input }), onePortfolioItem),
  updatePortfolioItem: (itemId: string, input: Partial<PortfolioInput>) =>
    mapped(request("PUT", `/api/pro/portfolio/${id(itemId)}`, { body: input }), onePortfolioItem),
  deletePortfolioItem: (itemId: string) =>
    mapped(request("DELETE", `/api/pro/portfolio/${id(itemId)}`), shape({ deletedId: f.str() })),
};
