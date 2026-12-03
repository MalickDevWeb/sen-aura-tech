/**
 * Faux serveur — domaine c. Academy, espace formateur, certificats.
 * Fichier propre à ce domaine (aucun autre agent ne le modifie). Déjà enregistré dans mock/index.ts.
 * Mêmes règles que la future API (voir contract/domains/academy.ts) :
 * - un formateur ne lit / modifie que SES formations et les inscriptions à SES formations (admin : tout) ;
 * - chaque corps est revalidé avec le schéma zod du formulaire (400 + fieldErrors) ;
 * - aucun faux succès : inscription payante = EN_ATTENTE, certificat seulement si progression 100 %.
 *
 * Données de démo complémentaires : `ensureAcademySeed` (idempotente, rappelée par chaque handler pour survivre
 * à une remise à zéro de la base), sans modifier seed.ts.
 */
// Point d'entrée : les routes sont rangées par sujet dans ./academy/
import type { MockRoute } from "../router";
import { studentRoutes } from "./academy/student";
import { trainerCourseRoutes } from "./academy/trainer-courses";
import { trainerStudentRoutes } from "./academy/trainer-students";
import { trainerProfileRoutes } from "./academy/trainer-profile";
import { adminCatalogRoutes } from "./academy/admin-catalog";
import { route } from "./academy/shared";
export { ensureAcademySeed } from "./academy/shared";

/** Ordre conservé ; chaque route complète d'abord les données de démo (enveloppe `route`). */
export const academyRoutes: MockRoute[] = [
  ...studentRoutes,
  ...trainerCourseRoutes,
  ...trainerStudentRoutes,
  ...trainerProfileRoutes,
  ...adminCatalogRoutes,
].map(route);
