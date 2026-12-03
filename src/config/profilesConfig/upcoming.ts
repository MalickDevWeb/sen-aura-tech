/** Profils métier annoncés (à venir). */
import type { UpcomingProfileDefinition } from "./types";

export const UPCOMING_PROFILES_CATALOG: UpcomingProfileDefinition[] = [
  {
    id: "ARTISAN",
    title: "Artisan & Métiers d'Art",
    emoji: "🔨",
    category: "Artisanat & Réparation",
    description: "Pour les menuisiers, cordonniers, couturiers et réparateurs d'équipements.",
  },
  {
    id: "ASSOCIATION",
    title: "Association & ONG",
    emoji: "🌱",
    category: "Social & Développement",
    description: "Pour les collectes, adhésions et gestion de projets communautaires.",
  },
  {
    id: "RECRUTEUR",
    title: "Cabinet de Recrutement & RH",
    emoji: "🎯",
    category: "Emploi & Talents",
    description: "Pour la publication d'offres d'emploi, sourcing et validation des compétences.",
  },
  {
    id: "IMMOBILIER",
    title: "Agence Immobilière & Gestion",
    emoji: "🏢",
    category: "Immobilier & Foncier",
    description: "Pour la gestion des baux, mandats, visites et quittances de loyer.",
  },
  {
    id: "EVENEMENTIEL",
    title: "Organisateur d'Événements",
    emoji: "🎪",
    category: "Événements & Billetterie",
    description: "Pour la billetterie, gestion des prestataires et salons professionnels.",
  },
];
