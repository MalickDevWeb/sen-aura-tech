/** Sections « Pilotage » : services ouverts aux visiteurs et sections de la page d'accueil. */
import { LayoutList, Power } from "lucide-react";
import type { GroupDef, SectionDef } from "../types";

export const modulesSection: SectionDef = {
  id: "modules",
  label: "Services et modules",
  icon: Power,
  description:
    "Ouvrez ou fermez chaque service aux visiteurs. Un service fermé disparaît des menus et de l'accueil ; son adresse affiche « momentanément indisponible ». Les administrateurs gardent l'accès.",
  roots: ["modules"],
  groups: [
    {
      title: "Catalogues et programmes",
      fields: [
        { kind: "toggle", path: "modules.boutique", label: "Boutique" },
        { kind: "toggle", path: "modules.marketplace", label: "Marketplace des pros" },
        { kind: "toggle", path: "modules.academy", label: "Academy" },
        { kind: "toggle", path: "modules.ambassadeurs", label: "Programme ambassadeurs" },
        { kind: "toggle", path: "modules.partenaires", label: "Partenaires & écosystème" },
        { kind: "toggle", path: "modules.weeklyApps", label: "1 Semaine = 1 App" },
      ],
    },
    {
      title: "Outils",
      fields: [
        { kind: "toggle", path: "modules.quotes", label: "Demandes de devis", hint: "Fermé : les boutons « Demander un devis » mènent à la page Contact." },
        { kind: "toggle", path: "modules.aiAssistant", label: "Assistant IA" },
      ],
    },
  ],
};

const SECTION_LABELS: [key: string, label: string, defaultTitle: string][] = [
  ["services", "Nos pôles d'expertise", "Nos 6 pôles d'expertise"],
  ["about", "À quoi sert SEN AURA TECH ?", "À quoi sert SEN AURA TECH ?"],
  ["steps", "Comment ça marche ?", "Comment ça marche ?"],
  ["spaces", "Un espace pour chaque profil", "Un espace pour chaque profil"],
  ["why", "Pourquoi nous choisir", "Pourquoi choisir SEN AURA TECH ?"],
  ["team", "Équipe dirigeante", ""],
  ["faq", "Questions fréquentes", "Questions fréquentes"],
  ["cta", "Bandeau final", "Ensemble pour un avenir digital"],
];

const sectionGroup = ([key, label, defaultTitle]: (typeof SECTION_LABELS)[number]): GroupDef => ({
  title: label,
  toggle: { kind: "toggle", path: `homeSections.${key}.enabled`, label: "Afficher" },
  fields:
    key === "team"
      ? []
      : [
          { kind: "text", path: `homeSections.${key}.title`, label: "Titre", placeholder: defaultTitle, hint: "Vide : titre par défaut." },
          ...(key === "cta" ? [] : [{ kind: "textarea" as const, path: `homeSections.${key}.subtitle`, label: "Sous-titre", rows: 2, hint: "Vide : texte par défaut." }]),
        ],
});

export const homeSectionsSection: SectionDef = {
  id: "homeSections",
  label: "Sections de l'accueil",
  icon: LayoutList,
  description: "Affichez ou masquez chaque section de la page d'accueil et personnalisez son titre. Le bandeau principal (photo, titre, chiffres) se règle dans « Vitrine d'accueil ».",
  roots: ["homeSections"],
  groups: SECTION_LABELS.map(sectionGroup),
};
