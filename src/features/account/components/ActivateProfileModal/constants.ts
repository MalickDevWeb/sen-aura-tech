import type React from "react";
import { Briefcase, GraduationCap, ShoppingBag } from "lucide-react";
import type { ProfileType } from "@/services/api/contracts";

export type Step = 1 | 2 | 3 | 4;
export const SELECTABLE: ProfileType[] = ["VENDEUR", "PROFESSIONAL", "FORMATEUR"];
export const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  VENDEUR: ShoppingBag,
  PROFESSIONAL: Briefcase,
  FORMATEUR: GraduationCap,
};

export const PROFESSIONS = [
  "Informaticien / Développeur / Expert IA",
  "Architecte & Ingénieur BTP",
  "Comptable & Expert-Comptable / Audit",
  "Consultant Stratégie & SI",
  "Électricien Bâtiment & Industriel",
  "Plombier & Installateur Sanitaire",
  "Designer UI/UX & Graphiste",
  "Juriste & Conseil Affaires",
  "Coach Professionnel & Formateur",
  "Énergie Solaire & Onduleurs",
  "Réseaux, Fibre & Vidéosurveillance",
  "Climatisation & Froid",
].map((p) => ({ value: p, label: p }));

export const REGIONS = [
  "Dakar",
  "Thiès",
  "Saint-Louis",
  "Diourbel",
  "Kaolack",
  "Ziguinchor",
  "Tambacounda",
  "Fatick",
  "Kolda",
  "Matam",
  "Louga",
  "Sédhiou",
  "Kaffrine",
  "Kédougou",
].map((r) => ({ value: r, label: r }));

export const PAYMENT_METHODS = [
  { id: "WAVE", label: "Wave" },
  { id: "ORANGE_MONEY", label: "Orange Money" },
  { id: "FREE_MONEY", label: "Free Money" },
  { id: "CARD", label: "Carte bancaire" },
] as const;

export const STEP_TITLES: Record<Step, string> = {
  1: "Quel espace professionnel activer ?",
  2: "Votre activité",
  3: "Choisissez votre formule",
  4: "Demande envoyée",
};
