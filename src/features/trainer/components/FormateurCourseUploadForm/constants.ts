/** Listes de choix du formulaire de formation. */
import { COURSE_LEVELS } from "@/services/api/contract/domains/academy.schemas";

export const COURSE_CATEGORIES = [
  "Énergie Solaire & Pompage",
  "IA & Data Science",
  "Sécurité SI & Vidéosurveillance",
  "Réseaux, Fibre & Télécoms",
  "Développement Web & Mobile",
  "Domotique & IoT Connecté",
  "Climatisation & Froid Solaire",
  "Projets IT & Entrepreneuriat",
];

export const LEVELS: string[] = [...COURSE_LEVELS];

/** Options d'un Select, en ajoutant la valeur courante si elle n'est pas dans la liste. */
export const withCurrent = (list: string[], v: string) =>
  (list.includes(v) ? list : [v, ...list]).map((x) => ({ value: x, label: x }));
