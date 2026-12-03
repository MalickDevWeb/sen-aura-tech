/** Paramètres : vitrine de l'accueil. */
// Onglets rangés dans ./home-tabs.ts et ./home-catalog-tabs.ts (aides communes : ./home-helpers.ts)
import { LayoutTemplate } from "lucide-react";
import type { SectionDef } from "../../types";
import { academyTab, boutiqueTab, prosTab } from "./home-catalog-tabs";
import { heroTab, testimonialsTab } from "./home-tabs";

export const showcaseSection: SectionDef = {
  id: "showcase",
  label: "Vitrine d'accueil",
  icon: LayoutTemplate,
  description:
    "Page d'accueil : le début du titre principal, les chiffres clés et les témoignages sont repris par le site.",
  roots: [
    "homeShowcase.hero",
    "homeShowcase.testimonials",
    "homeShowcase.marketplacePros",
    "homeShowcase.boutique",
    "homeShowcase.academy",
  ],
  tabs: [heroTab, testimonialsTab, prosTab, boutiqueTab, academyTab],
};
