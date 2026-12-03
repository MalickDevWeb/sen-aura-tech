/**
 * Faux serveur — Academy, salle de classe (contrat : contract/domains/classroom.ts ; règles : domains/academy).
 * Cloisonnement : un formateur ne gère que SES formations ; un apprenant n'accède qu'aux formations où il est
 * inscrit et à jour de paiement (payé ou gratuit). Les bonnes réponses des quiz ne sont jamais envoyées à
 * l'apprenant avant qu'il ait passé le quiz.
 */
// Point d'entrée : les routes sont rangées par sujet dans ./classroom/
import type { MockRoute } from "../router";
import { trainerRoutes } from "./classroom/trainer";
import { studentRoutes } from "./classroom/student";

/** Ordre conservé : le routeur prend la première route qui correspond. */
export const classroomRoutes: MockRoute[] = [...trainerRoutes, ...studentRoutes];
