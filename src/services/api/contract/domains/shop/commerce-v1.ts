/**
 * Contrat API, domaine b — nouveautés du backend Rust (api/contracts/v1/commerce.yaml) :
 * annulation d'une commande par le client (M17), expiration des commandes impayées, parrainage (M11),
 * note publique du vendeur (M23). Le schéma zod est LA règle : formulaire « Annuler ma commande » ET backend.
 */
import type { CancelReason } from "@/domains/commerce";
import { longText, z } from "@/shared/validation";
import type { EndpointSpec } from "../../endpoints";
import { B, E401 } from "./endpoint-common";

export type { CancelReason };

/** Champs d'annulation d'une commande (CommandeDto) : client, vendeur, admin et expiration. */
export interface OrderCancellationFields {
  /** Date d'annulation (statut ANNULEE). */
  cancelledAt?: string;
  /** CLIENT | VENDEUR | ADMIN | EXPIREE (commande non payée dans le délai). */
  cancelReason?: CancelReason;
  /** Motif libre saisi par le client en annulant (corps `reason`, facultatif). */
  cancelComment?: string;
  /** Vrai si le client peut encore l'annuler lui-même (EN_ATTENTE et paiement non confirmé). */
  canCancel?: boolean;
}

/** Note publique du vendeur (BoutiqueDto, M23) : 0 à 5, une décimale ; 0 et 0 avis tant qu'il n'est pas noté. */
export interface ShopRatingFields {
  rating?: number;
  reviewsCount?: number;
}

export const ORDER_CANCEL_REASON_MAX = 500;

/** Corps de POST /api/v1/commerce/commandes/{id}/annulation : motif facultatif (mêmes règles que les réservations). */
export const orderCancelSchema = z.object({
  reason: longText("Le motif", { min: 0, max: ORDER_CANCEL_REASON_MAX, required: false }).default(""),
});
export type OrderCancelInput = z.input<typeof orderCancelSchema>;

/** 422 du passage de commande : moyen de paiement désactivé par l'admin (rien n'est enregistré). */
export const PAYMENT_METHOD_UNAVAILABLE_MESSAGE =
  "Ce moyen de paiement n'est pas disponible pour le moment. Choisissez-en un autre.";

export const SHOP_V1_ENDPOINTS: EndpointSpec[] = [
  {
    id: "nouveau.commerce.commandes.annuler",
    method: "POST",
    path: "/api/v1/commerce/commandes/:id/annulation",
    auth: "user",
    request: `{ reason?: string (motif libre multiligne, 0 à ${ORDER_CANCEL_REASON_MAX} caractères, HTML refusé) } — orderCancelSchema`,
    response: '{ order: ShopOrderDTO } — status "ANNULEE", cancelReason "CLIENT", cancelledAt, canCancel false',
    errors: [
      {
        status: 400,
        when: `Motif trop long (« Le motif : ${ORDER_CANCEL_REASON_MAX} caractères maximum. ») → { error, fieldErrors }`,
      },
      E401,
      { status: 403, when: "Jeton « Voir comme » (lecture seule)" },
      { status: 404, when: "Commande introuvable ou d'un autre client (pas de distinction)" },
      {
        status: 409,
        when: "Paiement déjà confirmé (« Cette commande est déjà payée : contactez SEN AURA TECH pour l'annuler et être remboursé. ») ; commande en préparation, expédiée, livrée ou déjà annulée",
      },
    ],
    notes:
      "Seulement la commande du client connecté, EN_ATTENTE et dont le paiement n'est pas confirmé (canCancel). Stock de toutes les lignes " +
      "restitué une fois ; paiement attendu annulé ; commission d'ambassadeur en attente annulée. Journalisé ORDER_CANCELLED_BY_CLIENT. " +
      "Expiration : une commande EN_ATTENTE non payée 72 h après sa création est annulée automatiquement (cancelReason EXPIREE, stock restitué). " +
      "Écart signalé : le contrat v1 ne prévoit pas encore de corps ; `reason` (comme l'annulation d'une réservation) et `cancelComment` " +
      "sont proposés pour le motif facultatif du client.",
    status: "done",
    owner: B,
  },
  {
    id: "nouveau.commerce.commandes.rattacher",
    method: "POST",
    path: "/api/v1/commerce/commandes/:id/rattachement",
    auth: "user",
    request: "{ token: string } — claimToken rendu par POST /api/checkout/process à une commande sans compte",
    response: "{ order: ShopOrderDTO } — la commande est désormais dans « Mes commandes » du compte connecté",
    errors: [
      E401,
      { status: 403, when: "Jeton « Voir comme » (lecture seule)" },
      {
        status: 404,
        when: "Commande introuvable, déjà rattachée, jeton faux ou expiré (24 h) — pas de distinction",
      },
    ],
    notes:
      "Appelée à la connexion (ou création de compte) pour chaque commande passée sans compte dans ce navigateur " +
      "(jetons gardés 24 h dans localStorage, clé sat_commandes_a_rattacher). Le jeton n'est utilisable qu'une fois.",
    status: "done",
    owner: B,
  },
];
