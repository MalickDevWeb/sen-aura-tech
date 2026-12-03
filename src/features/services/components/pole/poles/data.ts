/** Pôles : contenus des 3 pages (solutions, infrastructures, conseil). */
import {
  Bell,
  Bot,
  Camera,
  ClipboardList,
  Cloud,
  Code2,
  Database,
  GanttChartSquare,
  GraduationCap,
  Handshake,
  Headphones,
  KeyRound,
  Network,
  ShieldCheck,
  Sun,
  TrendingUp,
  Waypoints,
} from "lucide-react";
import { cameraEstimator, diagnosticEstimator, solarEstimator, solutionsEstimator } from "./estimators";
import type { PoleData } from "./types";

/* ---------------- Les trois pôles ---------------- */

const WHY_COMMON = ["Expertise reconnue au Sénégal", "Solutions sur mesure", "Accompagnement dédié"];

export const POLES: Record<"solutions" | "infrastructures" | "conseil", PoleData> = {
  solutions: {
    pole: "SOLUTIONS_NUMERIQUES",
    tab: "solutions_numeriques",
    name: "Solutions Numériques",
    hero: {
      title: "Solutions Numériques",
      tagline: "Développez, innovez, accélérez !",
      text: "Des solutions digitales sur mesure pour votre entreprise, votre projet ou votre carrière.",
      image: "/images/pages/solutions.webp",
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
  },

  infrastructures: {
    pole: "INFRASTRUCTURES_TECHNIQUES",
    tab: "infrastructures_techniques",
    name: "Infrastructures Tech",
    hero: {
      title: "Infrastructures Tech",
      tagline: "Sécurisez, connectez, alimentez !",
      text: "Étude, fourniture, installation et maintenance de vos équipements de sécurité, réseaux et énergie partout au Sénégal.",
      image: "/images/pages/infrastructures.webp",
    },
    offers: {
      title: "Nos Offres",
      subtitle: "Des installations fiables, posées par des techniciens certifiés",
      items: [
        {
          icon: Camera,
          title: "Vidéosurveillance IP",
          text: "Caméras HD et 4K, enregistreurs, consultation à distance sur mobile.",
        },
        {
          icon: Waypoints,
          title: "Fibre Optique",
          text: "Tirage, soudure et raccordement de fibre pour bâtiments et sites.",
        },
        {
          icon: Network,
          title: "Réseaux & Wi-Fi",
          text: "Câblage structuré, baies, Wi-Fi professionnel et téléphonie IP.",
        },
        { icon: KeyRound, title: "Contrôle d'Accès", text: "Badges, biométrie, interphones et pointage du personnel." },
        {
          icon: Sun,
          title: "Énergie Solaire",
          text: "Kits et centrales photovoltaïques, onduleurs et batteries lithium.",
        },
        {
          icon: Bell,
          title: "Alarme & Sécurité",
          text: "Alarmes anti-intrusion, détection incendie et télésurveillance.",
        },
      ],
    },
    expertise: {
      title: "Nos Domaines d'Intervention",
      subtitle: "De l'étude technique à la maintenance",
      image: "/images/pages/banner-network.webp",
      items: [
        "Vidéosurveillance & contrôle d'accès",
        "Fibre optique & réseaux informatiques",
        "Téléphonie IP & standard (IPBX)",
        "Énergie solaire & électricité technique",
        "Domotique & bâtiment connecté",
        "Alarmes & détection incendie",
        "Maintenance préventive & SAV",
        "Location de matériel technique",
      ],
    },
    why: {
      image: "/images/pages/conseil.webp",
      items: ["Techniciens certifiés", "Matériel garanti", "Intervention rapide & SAV"],
    },
    estimators: [cameraEstimator, solarEstimator],
    estimatorSection: {
      button: "Estimer mon installation",
      title: "Nos simulateurs",
      subtitle: "Estimez votre installation, puis envoyez-la en demande de devis en un clic.",
    },
    related: [
      { label: "Matériel en Boutique", tab: "boutique" },
      { label: "Trouver un technicien", tab: "marketplace" },
    ],
  },

  conseil: {
    pole: "CONSEIL",
    tab: "conseil",
    name: "Conseil & Ingénierie",
    hero: {
      title: "Conseil & Ingénierie",
      tagline: "Analysez, planifiez, réussissez !",
      text: "Audit, stratégie digitale et pilotage de projets pour entreprises, administrations, ONG et startups.",
      image: "/images/pages/conseil.webp",
    },
    offers: {
      title: "Nos Offres",
      subtitle: "Un accompagnement expert, de l'idée au résultat",
      items: [
        {
          icon: ShieldCheck,
          title: "Audit Sécurité SI",
          text: "Évaluation des risques, tests d'intrusion et plan de remédiation.",
        },
        {
          icon: TrendingUp,
          title: "Transformation Digitale",
          text: "Schéma directeur, dématérialisation et conduite du changement.",
        },
        {
          icon: ClipboardList,
          title: "Cahier des Charges",
          text: "Expression du besoin, spécifications et dossiers d'appel d'offres.",
        },
        {
          icon: GanttChartSquare,
          title: "Gestion de Projet",
          text: "Pilotage PMO, planning, suivi-évaluation et reporting bailleurs.",
        },
        {
          icon: GraduationCap,
          title: "Formation des Équipes",
          text: "Renforcement de capacités sur site ou à distance, certifiant.",
        },
        {
          icon: Handshake,
          title: "Accompagnement",
          text: "Conseil aux PME, appui aux startups et aux administrations.",
        },
      ],
    },
    expertise: {
      title: "Notre Accompagnement",
      subtitle: "Pour entreprises, administrations, ONG et startups",
      image: "/images/pages/academy.webp",
      items: [
        "Transformation digitale & SDSI",
        "Gestion de projet (PMO)",
        "Suivi & évaluation (M&E)",
        "Audit, qualité & normes ISO",
        "Gouvernance & administration publique",
        "Études & recherche",
        "Rédaction professionnelle & DAO",
        "Accompagnement de startups",
      ],
    },
    why: {
      image: "/images/pages/banner-code.webp",
      items: ["Consultants expérimentés", "Méthodes éprouvées", "Livrables clairs et mesurables"],
    },
    estimators: [diagnosticEstimator],
    estimatorSection: {
      button: "Pré-diagnostic gratuit",
      title: "Pré-diagnostic gratuit",
      subtitle: "Cadrez votre besoin en trois questions, puis demandez à être rappelé.",
    },
    related: [
      { label: "Formations Academy", tab: "academy" },
      { label: "Nous contacter", tab: "contact" },
    ],
  },
};
