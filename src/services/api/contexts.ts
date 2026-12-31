/**
 * Carte des domaines métier (« bounded contexts », DDD) — préparation des microservices.
 *
 * Chaque domaine deviendra un service backend indépendant (sa base de données, ses règles, son déploiement).
 * Le frontend sait déjà, pour chaque route `/api/...`, à quel domaine elle appartient :
 *   - aujourd'hui tout part vers la même adresse (passerelle unique ou backend unique) ;
 *   - demain, une variable d'environnement par domaine suffit pour envoyer ses appels vers son propre service,
 *     sans toucher une ligne des écrans.
 *
 * Règles (voir ARCHITECTURE.md § Domaines) :
 *   - une route appartient à un seul domaine (le premier préfixe qui correspond, du plus précis au plus général) ;
 *   - un domaine ne lit jamais les données d'un autre : il passe par l'API publique de l'autre (ou par un identifiant) ;
 *   - la session (cookies httpOnly émis par « identite ») est acceptée par tous les services.
 */

export type BoundedContext =
  | "identite"
  | "commerce"
  | "prestations"
  | "academy"
  | "devis"
  | "intelligence"
  | "ambassadeurs"
  | "partenaires"
  | "support"
  | "contenu"
  | "avis"
  | "paiements"
  | "abonnements";

export interface ContextInfo {
  /** Nom lisible */
  label: string;
  /** Nom du futur microservice */
  service: string;
  /** Préfixes de routes appartenant à ce domaine */
  prefixes: string[];
}

export const CONTEXTS: Record<BoundedContext, ContextInfo> = {
  identite: {
    label: "Identité & accès",
    service: "identity-service",
    prefixes: [
      "/api/v1/identite",
      "/api/v1/plateforme",
      "/api/auth",
      "/api/profiles",
      "/api/admin/users",
      "/api/admin/profiles",
      "/api/admin/view-as",
      "/api/admin/security",
      "/api/admin/audit-log",
      "/api/admin/spaces",
      "/api/users",
      "/api/db/users",
      "/api/security",
    ],
  },
  commerce: {
    label: "Commerce (boutique, vendeurs, commandes)",
    service: "commerce-service",
    prefixes: [
      "/api/v1/commerce",
      "/api/db/products",
      "/api/products",
      "/api/checkout",
      "/api/orders",
      "/api/db/orders",
      "/api/vendor",
      "/api/admin/orders",
    ],
  },
  prestations: {
    label: "Prestations (pros, missions, réservations)",
    service: "services-service",
    prefixes: [
      "/api/v1/prestations",
      "/api/pro",
      "/api/marketplace",
      "/api/db/bookings",
      "/api/db/providers",
      "/api/providers",
      "/api/admin/providers",
      "/api/client",
    ],
  },
  academy: {
    label: "Academy (formations, formateurs, certificats)",
    service: "academy-service",
    prefixes: [
      "/api/v1/academy",
      "/api/courses",
      "/api/db/courses",
      "/api/trainer",
      "/api/certificates",
      "/api/admin/academy",
      "/api/classroom",
    ],
  },
  devis: {
    label: "Devis & projets",
    service: "quotes-service",
    prefixes: ["/api/v1/devis", "/api/quotes", "/api/db/quotes"],
  },
  intelligence: {
    label: "Intelligence commerciale",
    service: "intelligence-service",
    prefixes: ["/api/v1/intelligence"],
  },
  ambassadeurs: {
    label: "Programme ambassadeurs",
    service: "ambassadors-service",
    prefixes: ["/api/v1/ambassadeurs", "/api/ambassadors"],
  },
  partenaires: {
    label: "Partenaires",
    service: "partners-service",
    prefixes: ["/api/v1/partenaires", "/api/partners"],
  },
  support: {
    label: "Support, notifications & documents",
    service: "support-service",
    prefixes: [
      "/api/v1/support",
      "/api/v1/documents",
      "/api/admin/document-shares",
      "/api/document-shares",
      "/api/tickets",
      "/api/email",
      "/api/whatsapp",
      "/api/notifications",
      "/api/documents",
      "/api/invoices",
      "/api/ai",
      "/api/community",
    ],
  },
  avis: {
    label: "Avis clients & fiabilité",
    service: "reviews-service",
    prefixes: ["/api/v1/avis", "/api/reviews", "/api/admin/reliability", "/api/admin/reviews"],
  },
  contenu: {
    label: "Contenu du site & médias",
    service: "content-service",
    prefixes: [
      "/api/v1/contenu",
      "/api/v1/techniques",
      "/api/config",
      "/api/admin/config",
      "/api/media",
      "/api/upload",
      "/api/health",
    ],
  },
  paiements: {
    label: "Paiements (Wave, Orange Money, reversements)",
    service: "payments-service",
    prefixes: ["/api/v1/paiements"],
  },
  abonnements: {
    label: "Abonnements des profils pro",
    service: "subscriptions-service",
    prefixes: ["/api/v1/abonnements"],
  },
};

/** Préfixes triés du plus long au plus court (le plus précis l'emporte). */
const ROUTE_TABLE: [string, BoundedContext][] = (Object.entries(CONTEXTS) as [BoundedContext, ContextInfo][])
  .flatMap(([ctx, info]) => info.prefixes.map((p) => [p, ctx] as [string, BoundedContext]))
  .sort((a, b) => b[0].length - a[0].length);

/** Domaine propriétaire d'une route (`/api/vendor/orders?x=1` → "commerce"). `null` si non répertoriée. */
export function contextOfPath(path: string): BoundedContext | null {
  const clean = path.split("?")[0];
  for (const [prefix, ctx] of ROUTE_TABLE) {
    if (clean === prefix || clean.startsWith(prefix + "/")) return ctx;
  }
  return null;
}

/*
 * Adresse de chaque service. Production : `NEXT_PUBLIC_API_URL=https://api.senauratech.com` (même site que www : le
 * cookie de session `SameSite=Lax` est envoyé, et le backend voit la vraie adresse IP de chaque visiteur).
 * Vide = même origine que le site (`/api/...`, relayé par Next : développement et prévisualisations).
 * Next.js n'injecte que les variables écrites en toutes lettres : d'où la liste explicite.
 */
const DEFAULT_BASE = process.env.NEXT_PUBLIC_API_URL || "";
const SERVICE_URLS: Record<BoundedContext, string | undefined> = {
  identite: process.env.NEXT_PUBLIC_API_URL_IDENTITE,
  commerce: process.env.NEXT_PUBLIC_API_URL_COMMERCE,
  prestations: process.env.NEXT_PUBLIC_API_URL_PRESTATIONS,
  academy: process.env.NEXT_PUBLIC_API_URL_ACADEMY,
  devis: process.env.NEXT_PUBLIC_API_URL_DEVIS,
  intelligence: process.env.NEXT_PUBLIC_API_URL_INTELLIGENCE,
  ambassadeurs: process.env.NEXT_PUBLIC_API_URL_AMBASSADEURS,
  partenaires: process.env.NEXT_PUBLIC_API_URL_PARTENAIRES,
  support: process.env.NEXT_PUBLIC_API_URL_SUPPORT,
  contenu: process.env.NEXT_PUBLIC_API_URL_CONTENU,
  avis: process.env.NEXT_PUBLIC_API_URL_AVIS,
  paiements: process.env.NEXT_PUBLIC_API_URL_PAIEMENTS,
  abonnements: process.env.NEXT_PUBLIC_API_URL_ABONNEMENTS,
};

/** Adresse de base du service qui sert cette route (sans « / » final). */
export function serviceBaseUrl(path: string): string {
  const ctx = contextOfPath(path);
  const base = (ctx && SERVICE_URLS[ctx]) || DEFAULT_BASE;
  return base.replace(/\/+$/, "");
}
