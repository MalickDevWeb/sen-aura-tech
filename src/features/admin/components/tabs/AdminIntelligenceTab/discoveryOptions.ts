import {
  INTELLIGENCE_DISCOVERY_CATEGORIES,
  type IntelligenceDiscoveryCategory,
} from "@/services/api/contract/domains/intelligence";

const CATEGORY_LABELS: Record<IntelligenceDiscoveryCategory, string> = {
  COMMERCE: "Commerces et boutiques",
  RESTAURANT: "Restaurants et cafés",
  HOTEL: "Hôtels et hébergements",
  EDUCATION: "Écoles et centres de formation",
  BUREAU: "Bureaux et cabinets",
  CONSTRUCTION: "Construction",
  TRANSPORT: "Transport",
  LOGISTIQUE: "Logistique",
};

export const CATEGORY_OPTIONS = INTELLIGENCE_DISCOVERY_CATEGORIES.map((category) => ({
  value: category,
  label: CATEGORY_LABELS[category],
}));

export const formatDiscoveryDate = (value: string) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
