/** Configuration d'usine : vitrine de l'accueil (textes du héros) et écosystème. */
import type { SystemConfig } from "./types";

export const HERO_SUBTITLE =
  "Projets numériques, installations techniques, formations, professionnels vérifiés et boutique : la plateforme complète pour réussir votre transformation digitale au Sénégal.";
export const LEGACY_HERO_SUBTITLE =
  "L'écosystème numérique numéro 1 réunissant solutions logiciels, équipements techniques, professionnels certifiés, académie certifiante et marketplace.";

export const DEFAULT_HOME_SHOWCASE: SystemConfig["homeShowcase"] = {
  hero: {
    badgeText: "Plateforme Unifiée Technologique & Services au Sénégal",
    mainTitleLine1: "Innovez, Connectez & Transformez votre avenir avec",
    mainTitleAura: "SEN AURA",
    mainTitleTech: "TECH",
    subtitle: HERO_SUBTITLE,
    imageUrl: "",
    quoteButtonText: "Demander un Devis Gratuit",
    aiButtonText: "Consulter SEN AURA AI",
    stats: {
      projectsValue: "+250",
      projectsLabel: "Projets livrés",
      prosValue: "+10K",
      prosLabel: "Utilisateurs",
      studentsValue: "6",
      studentsLabel: "Pôles d'expertise",
      satisfactionValue: "99%",
      satisfactionLabel: "Satisfaction",
    },
  },
  marketplacePros: {
    enabled: true,
    eyebrow: "MARKETPLACE PROS SÉNÉGAL",
    title: "Professionnels Certifiés Récents",
    viewAllText: "Voir tous les pros",
    items: [],
  },
  boutique: {
    enabled: true,
    eyebrow: "ÉQUIPEMENTS TECHNOLOGIQUES",
    title: "Sélection Boutique SEN AURA",
    viewAllText: "Accéder au catalogue",
    items: [],
  },
  academy: {
    enabled: true,
    eyebrow: "SEN AURA ACADEMY",
    title: "Formations & Certifications Professionnelles",
    subtitle: "Montez en compétences sur les technologies d'avenir avec nos experts sénégalais et internationaux.",
    viewAllText: "Voir toutes les formations",
    items: [],
  },
  testimonials: {
    enabled: true,
    title: "Ils nous font confiance",
    items: [],
  },
  weeklySolutions: {
    enabled: true,
    eyebrow: "INITIATIVE FLAGSHIP NATIONALE • SEN AURA TECH",
    title: "Programme « 1 SEMAINE = 1 APPLICATION = 1 SOLUTION »",
    subtitle:
      "Chaque semaine, l'équipe d'ingénieurs et les talents certifiés de SEN AURA TECH & ACADEMY conçoivent, développent et déploient une solution 100% opérationnelle.",
    items: [],
  },
  community: {
    enabled: true,
    eyebrow: "REJOIGNEZ LA NOUVELLE VAGUE TECH AFRICAINE",
    title: "Construisons l'Avenir Technologique du Sénégal",
    description:
      "SEN AURA TECH fédère développeurs, ingénieurs, techniciens certifiés et porteurs de projets dans un écosystème dynamique.",
    whatsappGroupLink: "https://chat.whatsapp.com/LK5n8rhjbtfD4RVMeeZmon?s=cl&p=a&ilr=4",
    whatsappPhone: "+221 70 533 46 11",
    whatsappQrCodeImage: "",
  },
};

export const DEFAULT_ECOSYSTEM: SystemConfig["ecosystem"] = {
  aboutText: "",
  partnersTitle: "Nos partenaires",
  partnersSubtitle:
    "Entreprises, institutions et experts qui construisent avec nous l'écosystème numérique sénégalais.",
  partners: [],
  showAmbassadors: true,
  ambassadorsTitle: "Nos ambassadeurs",
};
