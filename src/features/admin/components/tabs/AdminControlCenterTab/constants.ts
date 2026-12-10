/** Pilotage du site : services, sections de l'accueil, inscriptions et schéma du message de maintenance. */
import type React from "react";
import {
  Bot,
  FileText,
  Flame,
  GraduationCap,
  HandHeart,
  Handshake,
  Rocket,
  ShoppingBag,
  Store,
  Users,
} from "lucide-react";
import type { HomeSectionKey, ModuleKey, SystemConfig } from "@/config/system-config";
import { longText, z } from "@/shared/validation";

/** Ouvre Paramètres sur une section précise (lu par AdminSettingsTab). */
export const SETTINGS_OPEN_KEY = "sat-settings-open";

export const MODULES: {
  key: ModuleKey;
  label: string;
  text: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "boutique", label: "Boutique", text: "Catalogue de matériel, panier et commandes.", icon: ShoppingBag },
  {
    key: "marketplace",
    label: "Marketplace des pros",
    text: "Recherche et réservation de professionnels.",
    icon: Store,
  },
  {
    key: "academy",
    label: "Academy",
    text: "Catalogue de formations, inscriptions et certificats.",
    icon: GraduationCap,
  },
  {
    key: "ambassadeurs",
    label: "Programme ambassadeurs",
    text: "Page du programme, candidatures, cartes vérifiées.",
    icon: Users,
  },
  {
    key: "partenaires",
    label: "Partenaires & écosystème",
    text: "Page écosystème, candidatures et badges partenaires.",
    icon: Handshake,
  },
  {
    key: "weeklyApps",
    label: "1 Semaine = 1 App",
    text: "Programme des applications livrées chaque semaine.",
    icon: Flame,
  },
  {
    key: "projects",
    label: "Projets & réalisations",
    text: "Catalogue public des projets livrés.",
    icon: Rocket,
  },
  {
    key: "donations",
    label: "Dons",
    text: "Page publique de collecte et de soutien aux projets.",
    icon: HandHeart,
  },
  {
    key: "quotes",
    label: "Demandes de devis",
    text: "Fermé : les boutons « Demander un devis » mènent à la page Contact.",
    icon: FileText,
  },
  { key: "aiAssistant", label: "Assistant IA", text: "Bouton et fenêtre de l'assistant.", icon: Bot },
];

export const SECTIONS: { key: HomeSectionKey; label: string }[] = [
  { key: "services", label: "Nos pôles d'expertise" },
  { key: "about", label: "À quoi sert SEN AURA TECH ?" },
  { key: "steps", label: "Comment ça marche ?" },
  { key: "spaces", label: "Un espace pour chaque profil" },
  { key: "why", label: "Pourquoi nous choisir" },
  { key: "team", label: "Équipe dirigeante" },
  { key: "faq", label: "Questions fréquentes" },
  { key: "cta", label: "Bandeau final" },
];

export const REGISTRATIONS: { key: keyof SystemConfig["security"]; label: string }[] = [
  { key: "allowClientRegistrations", label: "Clients" },
  { key: "allowProRegistrations", label: "Prestataires et vendeurs" },
  { key: "allowFormateurRegistrations", label: "Formateurs" },
  { key: "allowAmbassadorRegistrations", label: "Ambassadeurs" },
];

export const messageSchema = z.object({ message: longText("Le message", { min: 10, max: 400 }) });
