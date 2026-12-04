/**
 * Contrat API — domaine b. Boutique, marketplace multi-vendeurs, panier, espace vendeur, réservations.
 * Fichier propre à ce domaine : chaque route spécifiée ici remplace automatiquement l'entrée « todo »
 * correspondante (même méthode + chemin) dans contract/endpoints.ts.
 * Types : shop.types.ts. Schémas de validation (formulaires + faux serveur) : shop.schemas.ts.
 *
 * Règles multi-vendeurs (obligatoires, backend Rust compris) :
 * - un produit appartient au vendeur du jeton qui l'a créé (`vendorId` = `sub`) ; le corps ne choisit jamais le propriétaire ;
 * - un vendeur ne lit / modifie / supprime que SES produits (403 sinon) ;
 * - un vendeur ne voit que les commandes qui CONTIENNENT au moins un de ses produits, réduites à SES lignes et à
 *   SON sous-total (jamais le total global ni les lignes des autres vendeurs) ;
 * - il ne change le statut d'une commande que si TOUTES les lignes sont à lui (403 sinon : commande partagée gérée
 *   par SEN AURA TECH) ;
 * - les prix d'une commande sont relus côté serveur ; le paiement Wave / Orange Money est réglé hors site : la
 *   commande naît EN_ATTENTE (paiement EN_ATTENTE), seul l'admin passe le paiement à SUCCES.
 * - Toutes les entrées sont revalidées côté serveur avec les règles ci-dessous (400 `{ error, fieldErrors }`),
 *   texte brut uniquement (HTML / scripts refusés, séquences d'injection SQL refusées dans les champs courts),
 *   requêtes SQL paramétrées côté Rust.
 */
// Point d'entrée : routes rangées dans ./shop/
import type { EndpointSpec } from "../endpoints";
import { SHOP_VENDOR_ENDPOINTS } from "./shop/endpoints-vendor";
import { SHOP_ORDERS_ENDPOINTS } from "./shop/endpoints-orders";
import { SHOP_CATALOG_BOOKINGS_ENDPOINTS } from "./shop/endpoints-catalog-bookings";
import { SHOP_V1_ENDPOINTS } from "./shop/commerce-v1";

export const SHOP_ENDPOINTS: EndpointSpec[] = [
  ...SHOP_VENDOR_ENDPOINTS,
  ...SHOP_ORDERS_ENDPOINTS,
  ...SHOP_CATALOG_BOOKINGS_ENDPOINTS,
  ...SHOP_V1_ENDPOINTS,
];
