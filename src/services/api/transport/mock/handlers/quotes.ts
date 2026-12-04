/**
 * Faux serveur — domaine a (point d'entrée ; une route par sujet dans ./quotes/). Devis, contact (tickets), communauté, partenaires, documents, IA, notifications.
 * Mêmes règles que la future API Rust (voir contract/domains/quotes.ts) : chaque corps est revalidé avec LE schéma
 * zod du formulaire (400 + fieldErrors), propriétaire / rôle / lecture seule (403), 404, 409.
 *
 * Collections propres au domaine (absentes de db.ts) : ajoutées à la base à la volée par `domainA()`
 * (idempotent, survit à une remise à zéro de la base de démo).
 */
import type { MockRoute } from "../router";
import { devisRoutes } from "./quotes/devis";
import { devisAnnulationRoutes } from "./quotes/devis-annulation";
import { ticketsRoutes } from "./quotes/tickets";
import { partnersRoutes } from "./quotes/partners";
import { partnerProjectRoutes } from "./quotes/partner-projects";
import { documentsRoutes } from "./quotes/documents";
import { aiRoutes } from "./quotes/ai";

/** Ordre conservé : le routeur prend la première route qui correspond. */
export const quotesRoutes: MockRoute[] = [
  ...devisRoutes,
  ...devisAnnulationRoutes,
  ...ticketsRoutes,
  ...partnersRoutes,
  ...partnerProjectRoutes,
  ...documentsRoutes,
  ...aiRoutes,
];
