import {
  Award,
  ClipboardList,
  Ear,
  Eye,
  FileText,
  GraduationCap,
  HeartHandshake,
  Lightbulb,
  PenTool,
  Rocket,
  Search,
  Target,
  TrendingUp,
  Wrench,
} from "lucide-react";

/* ---------------- Contenu ---------------- */

export const KEY_FACTS = [
  { value: "6", label: "pôles d'expertise" },
  { value: "3", label: "cofondateurs" },
  { value: "6", label: "espaces dédiés (client, pro, vendeur…)" },
];

/** Mission et vision. */
export const MISSION_VISION = [
  {
    title: "Notre mission",
    text: "Rendre le numérique utile et accessible au Sénégal et en Afrique, en transformant des besoins concrets en solutions simples, fiables et durables.",
    Icon: Target,
  },
  {
    title: "Notre vision",
    text: "Bâtir un écosystème digital africain de référence, où entreprises, professionnels et talents grandissent ensemble.",
    Icon: Eye,
  },
];

/** Deux activités qui se renforcent l'une l'autre. */
export const ACTIVITIES = [
  {
    n: "01",
    title: "Réaliser vos projets",
    text: "Solutions numériques, infrastructures techniques et conseil : nous concevons, installons et maintenons les outils dont votre organisation a besoin.",
    cta: "Voir nos services",
    tab: "services",
  },
  {
    n: "02",
    title: "Faire grandir l'écosystème numérique",
    text: "Academy, Marketplace des Pros, Boutique, ambassadeurs et partenaires : une plateforme qui forme les talents et connecte les professionnels à leurs clients.",
    cta: "Découvrir l'écosystème",
    tab: "ecosystem",
  },
];

/** Notre approche : du besoin à l'impact. */
export const APPROACH = [
  { title: "Écouter", text: "Comprendre votre besoin réel et vos contraintes.", Icon: Ear },
  { title: "Analyser", text: "Étudier le terrain, l'existant et le budget.", Icon: Search },
  { title: "Concevoir", text: "Proposer une solution claire, chiffrée et adaptée.", Icon: PenTool },
  { title: "Réaliser", text: "Développer, installer et tester avec soin.", Icon: Wrench },
  { title: "Former", text: "Rendre vos équipes autonomes sur la solution.", Icon: GraduationCap },
  { title: "Mesurer l'impact", text: "Suivre, maintenir et améliorer dans la durée.", Icon: TrendingUp },
];

export const VALUES = [
  { title: "Innovation", text: "Des solutions modernes, pensées pour le Sénégal.", Icon: Lightbulb },
  { title: "Excellence", text: "Des pros vérifiés et un travail soigné.", Icon: Award },
  { title: "Solidarité", text: "Une communauté qui fait grandir chacun.", Icon: HeartHandshake },
  { title: "Impact", text: "Des résultats concrets pour les entreprises.", Icon: TrendingUp },
];

export const PROGRAMS = [
  { tab: "ecosystem", title: "Partenaires & Écosystème", text: "Rejoignez notre réseau d'entreprises et d'experts." },
  {
    tab: "ambassadeur",
    title: "Programme Ambassadeurs",
    text: "Recommandez nos solutions et touchez des commissions.",
  },
  {
    tab: "une_semaine_une_solution",
    title: "1 Semaine = 1 Application",
    text: "Chaque semaine, une solution livrée et opérationnelle.",
  },
];

/** « Vous avez un projet ? » */
export const PROJECT_STEPS = [
  { title: "Vous nous présentez votre besoin", Icon: ClipboardList },
  { title: "Nous étudions votre projet", Icon: Search },
  { title: "Nous vous proposons une offre chiffrée", Icon: FileText },
  { title: "Nous réalisons et vous accompagnons", Icon: Rocket },
];
