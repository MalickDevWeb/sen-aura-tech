/** Contrat API, domaine b : écritures admin du catalogue et réservations de la marketplace. */
import type { EndpointSpec } from "../../endpoints";
import { B, E400_FIELDS, E401, E403_ROLE, PRODUCT_RULES } from "./endpoint-common";

export const SHOP_CATALOG_BOOKINGS_ENDPOINTS: EndpointSpec[] = [
  /* ---------------- Catalogue : écritures admin ---------------- */
  {
    id: "products.adminCreate",
    method: "POST",
    path: "/api/db/products",
    auth: ["ADMIN"],
    request: `ProductInputDTO (name, category, priceFCFA, stock obligatoires ; mainMediaUrl facultatif ; featured ; status PUBLIE|BROUILLON|SUSPENDU). ${PRODUCT_RULES}`,
    response: "201 { product: VendorProductDTO }",
    errors: [E400_FIELDS, E401, E403_ROLE],
    notes: 'Produit officiel : vendorId = "sat-official", vendorName = "SEN AURA TECH".',
    status: "done",
    owner: B,
  },
  {
    id: "products.adminUpdate",
    method: "PUT",
    path: "/api/db/products/:id",
    auth: ["ADMIN"],
    request: `ProductInputDTO partiel. ${PRODUCT_RULES}`,
    response: "{ product: VendorProductDTO }",
    errors: [E400_FIELDS, E401, E403_ROLE, { status: 404, when: "Produit introuvable" }],
    notes:
      "L'admin peut modifier tout produit (y compris d'un vendeur) et le SUSPENDRE (masqué de la boutique, non modifiable par le vendeur).",
    status: "done",
    owner: B,
  },
  {
    id: "products.adminDelete",
    method: "DELETE",
    path: "/api/db/products/:id",
    auth: ["ADMIN"],
    response: "{ id }",
    errors: [E401, E403_ROLE, { status: 404, when: "Produit introuvable" }],
    status: "done",
    owner: B,
  },

  /* ---------------- Marketplace : réservations ---------------- */
  {
    id: "marketplace.book",
    method: "POST",
    path: "/api/marketplace/book",
    auth: "public",
    request:
      "BookingRequestDTO { proId (A-Z a-z 0-9 _ -, ≤ 80), date AAAA-MM-JJ (aujourd'hui ou après), time HH:MM entre 07:00 et 20:00, address 5–200, description? ≤ 1000, guestName? / guestPhone? (obligatoires sans session) }",
    response: "201 { booking: MarketplaceBookingDTO, bookingId, claimToken? (réservation invitée seulement) }",
    errors: [
      E400_FIELDS,
      { status: 403, when: "Lecture seule, ou réservation de sa propre fiche" },
      { status: 404, when: "Professionnel introuvable" },
      { status: 409, when: "Professionnel indisponible, ou même créneau déjà demandé par ce client" },
      { status: 429, when: "Sans session : 3 réservations invitées déjà envoyées avec ce téléphone en 24 h" },
    ],
    notes:
      "Avec session : client = compte (nom, téléphone relus côté serveur). Sans session : réservation invitée (guestName, guestPhone) " +
      "et claimToken à présenter après connexion (POST /api/v1/prestations/reservations/:id/rattachement, 24 h). " +
      "proName / proCategory / region / estimatedFCFA (= taux horaire × 2) relus depuis la fiche. " +
      "Statut EN_ATTENTE (confirmation par le pro). Visible du client (GET /api/client/bookings, GET /api/marketplace/bookings) et du pro (GET /api/pro/bookings).",
    status: "done",
    owner: B,
  },
  {
    id: "marketplace.myBookings",
    method: "GET",
    path: "/api/marketplace/bookings",
    auth: "user",
    response:
      '{ bookings: MyBookingDTO[] } — `as: "CLIENT"` (clientId = sub) ou `as: "PRO"` (fiche du pro rattachée à sub)',
    errors: [E401],
    status: "done",
    owner: B,
  },
  {
    id: "bookings.legacyCreate",
    method: "POST",
    path: "/api/db/bookings",
    auth: "user",
    request:
      "BookingDTO hérité { id?, proId, date, time, address, description? } — mêmes règles que POST /api/marketplace/book",
    response: "201 { booking } — ou 200 { booking, duplicate: true } si `id` existe déjà pour ce client (idempotent)",
    errors: [
      E400_FIELDS,
      E401,
      { status: 404, when: "Professionnel introuvable" },
      { status: 409, when: "id déjà utilisé par un autre compte" },
    ],
    notes: "Compatibilité (store.addBooking). Les nouveaux écrans utilisent POST /api/marketplace/book.",
    status: "done",
    owner: B,
  },
  {
    id: "bookings.adminList",
    method: "GET",
    path: "/api/db/bookings",
    auth: ["ADMIN"],
    response: "{ count: number, bookings: MarketplaceBookingDTO[] } (plus récentes d'abord)",
    errors: [E401, E403_ROLE],
    status: "done",
    owner: B,
  },
];
