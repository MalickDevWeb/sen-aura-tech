/**
 * Mappeurs du commerce — nouveautés v1 (api/contracts/v1/commerce.yaml) : annulation d'une commande (M17), expiration,
 * fiche boutique avec la note publique du vendeur (M23). Les commandes elles-mêmes : ./shop.ts et ./workspace.ts.
 */
import { CANCEL_REASONS } from "@/domains/commerce";
import type { OrderCancellationFields } from "../contract/domains/shop/commerce-v1";
import type { VendorShopProfileDTO } from "../contract/domains/shop.types";
import { f, mapper, type Spec } from "./core";

/**
 * Champs d'annulation, communs à la commande du client, de l'admin et de l'espace client.
 * Motif inconnu → absent (jamais un faux « annulée par le client ») ; `canCancel` absent ou illisible → absent (le bouton
 * « Annuler » ne s'affiche que sur un vrai `true`).
 */
export const orderCancellationSpec: Spec<OrderCancellationFields> = {
  cancelledAt: f.optDate(),
  cancelReason: f.optOneOf(CANCEL_REASONS),
  cancelComment: f.optStr(),
  canCancel: f.optBool(),
};

/** Fiche boutique (BoutiqueDto) avec la note publique du vendeur (0 à 5) et son nombre d'avis. */
export const toVendorShopProfile = mapper<VendorShopProfileDTO>({
  vendorId: f.str(),
  shopName: f.str(),
  category: f.str(),
  region: f.str(),
  address: f.str(),
  phone: f.str(),
  description: f.str(),
  guarantees: f.str(),
  logo: f.str(),
  isOpen: f.bool(true),
  rating: f.optNum(),
  reviewsCount: f.optNum().from("reviews", "nombreAvis"),
  updatedAt: f.date(),
});
