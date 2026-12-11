/** Paramètres : « 1 semaine = 1 application ». */
import { Flame } from "lucide-react";
import { DEFAULT_CATEGORIES } from "@/config/system-config";
import type { SectionDef } from "../../types";
import { weeklyProjectsCollection } from "./weekly-project-collection";
export const WEEKLY_CATEGORIES = DEFAULT_CATEGORIES.projects.map(({ label }) => label);

export const weeklySolutionsSection: SectionDef = {
  id: "weekly_solutions",
  label: "Projets & Réalisations",
  icon: Flame,
  description: "Gérez les projets présentés sur le site, leurs médias et leurs liens publics.",
  roots: ["homeShowcase.weeklySolutions"],
  groups: [
    {
      title: "En-tête de la section",
      toggle: { kind: "toggle", path: "homeShowcase.weeklySolutions.enabled", label: "Afficher sur le site" },
      fields: [
        { kind: "text", path: "homeShowcase.weeklySolutions.eyebrow", label: "Surtitre" },
        { kind: "text", path: "homeShowcase.weeklySolutions.title", label: "Titre" },
        { kind: "textarea", path: "homeShowcase.weeklySolutions.subtitle", label: "Sous-titre", rows: 2 },
      ],
    },
    {
      title: "Projets",
      description:
        "Seuls les projets actifs et publiés sont visibles. Les liens optionnels vides ne s'affichent pas sur le site. Les URL doivent commencer par https://.",
      collection: weeklyProjectsCollection,
    },
  ],
};
