/** DTO des services, devis, pros, réservations, produits, formations, commandes, tickets et contenus. */
// Point d'entrée : DTO rangés par sujet dans ./catalog/
export type {
  PoleType,
  ServiceDTO,
  QuoteItemDTO,
  QuoteRequestDTO,
  ProfessionalDTO,
  ServiceOfferDTO,
  BookingDTO,
} from "./catalog/services";
export type { ProductDTO, CourseDTO, CartItemDTO, OrderDTO, TicketDTO } from "./catalog/commerce";
export type { ProgramDTO, SolutionDTO, ChallengeDTO, PublicationDTO } from "./catalog/content";
