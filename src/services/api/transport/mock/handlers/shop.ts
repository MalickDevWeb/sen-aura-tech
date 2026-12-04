/**
 * Faux serveur — domaine b. Boutique, marketplace multi-vendeurs, panier, espace vendeur, réservations.
 * Mêmes règles que la future API (voir contract/domains/shop.ts) :
 *   - vendeur : SES produits ; commandes qui CONTIENNENT ses produits, réduites à SES lignes ;
 *     statut modifiable seulement si toutes les lignes sont à lui ;
 *   - commandes : prix relus côté serveur, paiement toujours EN_ATTENTE (jamais « payé » simulé) ;
 *   - toutes les entrées revalidées avec les schémas partagés (shop.schemas.ts) → 400 { error, fieldErrors }.
 *
 * Données propres au domaine (fiches boutique) : collection `vendorShops` ajoutée à la base simulée de façon
 * paresseuse et idempotente (survit au rechargement et à la remise à zéro), sans modifier seed.ts / db.ts.
 */
// Point d'entrée : les routes sont rangées par sujet dans ./shop/
import type { MockRoute } from "../router";
import { vendorRoutes } from "./shop/vendor";
import { orderRoutes } from "./shop/orders";
import { catalogAdminRoutes } from "./shop/catalog-admin";
import { bookingRoutes } from "./shop/bookings";
import { cancellationRoutes } from "./shop/cancellation";
export { OFFICIAL_VENDOR_ID, OFFICIAL_VENDOR_NAME } from "./shop/shared";

/** Ordre conservé : le routeur prend la première route qui correspond. */
export const shopRoutes: MockRoute[] = [
  ...vendorRoutes,
  ...orderRoutes,
  ...cancellationRoutes,
  ...catalogAdminRoutes,
  ...bookingRoutes,
];
