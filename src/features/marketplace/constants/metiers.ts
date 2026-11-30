import { Code2, Droplets, Hammer, Paintbrush, Wrench, Zap } from "lucide-react";
import type { CategoryGroup } from "@/shared/components/catalog";

/** Métiers affichés dans les filtres ; la catégorie libre de chaque pro y est rattachée par mots-clés. */
export const METIERS: CategoryGroup[] = [
  { id: "plombier", label: "Plombier", icon: Droplets, keywords: ["plomb", "sanitaire"] },
  { id: "electricien", label: "Électricien", icon: Zap, keywords: ["electri", "climatis", "solaire"] },
  {
    id: "informaticien",
    label: "Informaticien / Développeur",
    icon: Code2,
    keywords: ["develop", "logiciel", "software", "informati", "reseau", "fibre", "videosurveillance", "web"],
  },
  { id: "macon", label: "Maçon", icon: Hammer, keywords: ["macon", "btp", "construction", "architect", "carrel"] },
  { id: "peintre", label: "Peintre", icon: Paintbrush, keywords: ["peint", "decor"] },
  { id: "autres", label: "Autres", icon: Wrench },
];

export const RATING_FILTERS = [
  { value: "4.5", label: "4,5 ★ et plus" },
  { value: "4", label: "4 ★ et plus" },
  { value: "3", label: "3 ★ et plus" },
];

export const PRO_SORTS = [
  { value: "relevance", label: "Pertinence" },
  { value: "rating", label: "Mieux notés" },
  { value: "price-asc", label: "Tarif croissant" },
  { value: "jobs", label: "Plus de missions" },
];
