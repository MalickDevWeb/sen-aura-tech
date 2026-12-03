/** Profils métier : métadonnées du client et du vendeur. */
import type { ProfileMetadata } from "./types";

export const CLIENT_METADATA: ProfileMetadata = {
  id: "CLIENT",
  title: "Client",
  subtitle: "Acheteur, Donneur d'Ordre & Apprenant",
  emoji: "👤",
  badgeColor: "bg-amber-500/20 text-amber-300 border-amber-500/30",
  requiresSubscription: false,
  description: "Profil universel créé automatiquement et 100% gratuit à vie.",
  targetAudience: "Particuliers, entreprises et donneurs d'ordre.",
  coreFeatures: [
    "Acheter des produits sur la boutique tech & marketplace",
    "Demander des devis techniques chiffrés gratuitement",
    "Suivre ses commandes et livraisons en temps réel",
    "Télécharger ses devis validés et factures en PDF officiel",
    "Gérer ses favoris et articles sauvegardés",
    "Gérer son panier d'achats multi-vendeurs",
    "Gérer ses adresses de livraison et de facturation",
    "Communiquer en direct avec les vendeurs et prestataires pro",
  ],
};
export const VENDEUR_METADATA: ProfileMetadata = {
  id: "VENDEUR",
  title: "Vendeur / Boutiquier",
  subtitle: "Commerçants, Grossistes & Boutiques",
  emoji: "🛍️",
  badgeColor: "bg-sky-500/20 text-sky-300 border-sky-500/30",
  requiresSubscription: true,
  description: "Destiné aux commerçants et distributeurs souhaitant vendre leurs produits sur la plateforme.",
  targetAudience: "Commerçants, boutiques physiques, distributeurs et grossistes.",
  coreFeatures: [
    "Création et personnalisation d'une boutique officielle",
    "Gestion complète du catalogue produits (photos HD Cloudinary)",
    "Gestion des stocks et alertes de réapprovisionnement",
    "Gestion et suivi des commandes clients",
    "Création de promotions et bannières promotionnelles",
    "Gestion des codes coupons et remises spéciales",
    "Portefeuille de revenus et retraits Wave / OM",
    "Statistiques détaillées des ventes et conversion",
    "Gestion des livraisons et bordereaux d'expédition",
    "Génération automatique des factures clients en PDF",
  ],
};
