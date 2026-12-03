/**
 * Espace prestataire — fonctions typées (domaine d). Contrat : contract/domains/workspace.ts.
 * Les corps sont validés avec les schémas du contrat côté formulaire, puis revalidés par le serveur.
 */
import type { BookingDTO } from "../contract/types";
import type {
  PortfolioInput,
  PortfolioItemDTO,
  ProEarningsDTO,
  ProMissionDTO,
  ProBookingStatusInput,
  ProMissionStatusInput,
  ProPayoutDTO,
  ProPayoutInput,
  ProProfileDTO,
  ProProfileUpdateInput,
  ProStatsDTO,
} from "../contract/domains/workspace";
import type { MarketplaceBookingDTO } from "../contract/domains/shop.types";
import { request } from "../transport";

const id = (v: string) => encodeURIComponent(v);

export const providerApi = {
  profile: () => request<{ profile: ProProfileDTO }>("GET", "/api/pro/profile"),
  /** Création ou mise à jour complète de la fiche (upsert). */
  saveProfile: (input: ProProfileUpdateInput) =>
    request<{ profile: ProProfileDTO }>("POST", "/api/pro/profile", { body: input }),
  /** Mise à jour partielle (disponibilité, zones…). 404 si la fiche n'existe pas encore. */
  updateProfile: (input: ProProfileUpdateInput) =>
    request<{ profile: ProProfileDTO }>("PUT", "/api/pro/profile", { body: input }),

  missions: () => request<{ missions: ProMissionDTO[] }>("GET", "/api/pro/missions"),
  acceptMission: (missionId: string) =>
    request<{ mission: ProMissionDTO }>("POST", `/api/pro/missions/${id(missionId)}/accept`),
  updateMissionStatus: (missionId: string, input: ProMissionStatusInput) =>
    request<{ mission: ProMissionDTO }>("PUT", `/api/pro/missions/${id(missionId)}/status`, { body: input }),

  stats: () => request<{ stats: ProStatsDTO }>("GET", "/api/pro/stats"),
  earnings: () => request<{ earnings: ProEarningsDTO; payoutHistory: ProPayoutDTO[] }>("GET", "/api/pro/earnings"),
  requestPayout: (input: ProPayoutInput) =>
    request<{ payout: ProPayoutDTO; earnings: ProEarningsDTO }>("POST", "/api/pro/payouts/request", { body: input }),
  bookings: () => request<{ bookings: BookingDTO[] }>("GET", "/api/pro/bookings"),
  /** Accepter (CONFIRMEE) / refuser (ANNULEE) une réservation Marketplace, puis la faire avancer. */
  setBookingStatus: (bookingId: string, input: ProBookingStatusInput) =>
    request<{ booking: MarketplaceBookingDTO }>("PUT", `/api/pro/bookings/${id(bookingId)}/status`, { body: input }),

  /** Sans argument : ses réalisations (masquées comprises). Avec `proId` : vue publique d'un prestataire. */
  portfolio: (proId?: string) =>
    request<{ portfolio: PortfolioItemDTO[] }>("GET", "/api/pro/portfolio", { query: { proId } }),
  createPortfolioItem: (input: PortfolioInput) =>
    request<{ portfolio: PortfolioItemDTO }>("POST", "/api/pro/portfolio", { body: input }),
  updatePortfolioItem: (itemId: string, input: Partial<PortfolioInput>) =>
    request<{ portfolio: PortfolioItemDTO }>("PUT", `/api/pro/portfolio/${id(itemId)}`, { body: input }),
  deletePortfolioItem: (itemId: string) => request<{ deletedId: string }>("DELETE", `/api/pro/portfolio/${id(itemId)}`),
};
