/**
 * Données de démo : formations gratuites (prix 0 FCFA). L'inscription est enregistrée en GRATUIT et ouvre la salle
 * de classe tout de suite, sans paiement (même parcours que les formations payantes, sans l'étape de règlement).
 */
import { type MockCourse } from "../db";
import { course } from "./catalog";
import { ID, IMG } from "./helpers";

export function seedFreeCourses(): MockCourse[] {
  const t1 = { ownerId: ID.trainer1, instructorName: "Aminata Sy" };
  const t2 = { ownerId: ID.trainer2, instructorName: "Cheikh Ba" };
  return [
    course({
      id: "CRS-FREE-001",
      ...t1,
      title: "Premiers pas en programmation web",
      category: "Informatique & Dev",
      level: "Débutant",
      durationHours: 6,
      priceFCFA: 0,
      rating: 4.7,
      studentsEnrolled: 342,
      thumbnail: IMG.code,
      lessonsCount: 10,
      description: "HTML, CSS et un peu de JavaScript : publiez votre première page en une après-midi.",
    }),
    course({
      id: "CRS-FREE-002",
      ...t1,
      title: "Découvrir l'intelligence artificielle",
      category: "Intelligence Artificielle",
      level: "Débutant",
      durationHours: 4,
      priceFCFA: 0,
      rating: 4.8,
      studentsEnrolled: 289,
      thumbnail: IMG.academy,
      lessonsCount: 8,
      description: "Comprendre ce que fait une IA, l'utiliser au travail et éviter ses pièges, sans prérequis.",
    }),
    course({
      id: "CRS-FREE-003",
      ...t2,
      title: "Les bons réflexes de cybersécurité",
      category: "Infrastructures & Sécurité",
      level: "Tous niveaux",
      durationHours: 3,
      priceFCFA: 0,
      rating: 4.9,
      studentsEnrolled: 415,
      thumbnail: IMG.network,
      lessonsCount: 7,
      description: "Mots de passe, arnaques au mobile money, sauvegardes : protéger son téléphone et son entreprise.",
    }),
  ];
}
