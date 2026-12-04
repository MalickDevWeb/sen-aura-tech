/** Pôles : contenu de la page « solutions ». */
import { Bot, Cloud, Code2, Database, Headphones, TrendingUp } from "lucide-react";
import { solutionsEstimator } from "./estimators";
import type { PoleData } from "./types";

const WHY_COMMON = ["Expertise reconnue au Sénégal", "Solutions sur mesure", "Accompagnement dédié"];

export const SOLUTIONS_POLE: PoleData = {
  pole: "SOLUTIONS_NUMERIQUES",
  tab: "solutions_numeriques",
  name: "Solutions Numériques",
  hero: {
    title: "Solutions Numériques",
    tagline: "Développez, innovez, accélérez !",
    text: "Des solutions digitales sur mesure pour votre entreprise, votre projet ou votre carrière.",
    image: "/images/pages/solutions.webp",
    banner: {
      src: "/images/banners/solutions-numeriques-large.webp",
      alt: "SEN AURA TECH Solutions Numériques : des solutions digitales innovantes pour un monde connecté. Développement web et mobile, ERP et CRM, cloud et hébergement, transformation digitale, support et maintenance.",
      width: 2172,
      height: 724,
    },
  },
  offers: {
    title: "Nos Offres",
    subtitle: "Une expertise complète pour vos projets",
    items: [
      {
        icon: Code2,
        title: "Développement Web & Mobile",
        text: "Sites, plateformes et applications Android / iOS avec paiement Wave et Orange Money.",
      },
      {
        icon: Database,
        title: "ERP & CRM",
        text: "Gestion commerciale, stocks, RH et relation client adaptées à votre activité.",
      },
      {
        icon: Bot,
        title: "Agents IA",
        text: "Chatbots, assistants métier, automatisation et lecture de documents (OCR).",
      },
      {
        icon: Cloud,
        title: "Cloud & Hébergement",
        text: "Hébergement, noms de domaine, DevOps, sauvegardes et supervision.",
      },
      {
        icon: TrendingUp,
        title: "Transformation Digitale",
        text: "Numérisation des processus et accompagnement au changement.",
      },
      {
        icon: Headphones,
        title: "Support & Maintenance",
        text: "Maintenance applicative, mises à jour de sécurité et assistance utilisateurs.",
      },
    ],
  },
  expertise: {
    title: "Nos Solutions Digitales",
    subtitle: "Des solutions innovantes pour votre croissance",
    image: "/images/pages/banner-code.webp",
    items: [
      "Développement Web & Mobile",
      "ERP, CRM & logiciels métier",
      "Agents IA & automatisation",
      "Cloud, DevOps & hébergement",
      "Cybersécurité & audit applicatif",
      "Bureau d'études & cahier des charges",
      "Maintenance & support technique",
      "Formations numériques",
    ],
  },
  why: { image: "/images/pages/banner-network.webp", items: WHY_COMMON },
  estimators: [solutionsEstimator],
  estimatorSection: {
    button: "Estimer mon projet",
    title: "Simulateur de devis",
    subtitle: "Obtenez une première estimation, puis envoyez-la en demande de devis en un clic.",
  },
  related: [
    { label: "Programme « 1 semaine, 1 solution »", tab: "une_semaine_une_solution" },
    { label: "Formations Academy", tab: "academy" },
  ],
};
