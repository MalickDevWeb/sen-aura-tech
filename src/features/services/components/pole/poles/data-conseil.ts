/** Pôles : contenu de la page « conseil ». */
import { ClipboardList, GanttChartSquare, GraduationCap, Handshake, ShieldCheck, TrendingUp } from "lucide-react";
import { diagnosticEstimator } from "./estimators";
import type { PoleData } from "./types";

export const CONSEIL_POLE: PoleData = {
  pole: "CONSEIL",
  tab: "conseil",
  name: "Conseil & Ingénierie",
  hero: {
    title: "Conseil & Ingénierie",
    tagline: "Analysez, planifiez, réussissez !",
    text: "Audit, stratégie digitale et pilotage de projets pour entreprises, administrations, ONG et startups.",
    image: "/images/pages/conseil.webp",
    banner: {
      src: "/images/banners/conseil-ingenierie-large.webp",
      alt: "Conseil & Ingénierie SEN AURA TECH : analysez, planifiez, réussissez ! Audit sécurité SI, stratégie digitale et gestion de projet pour entreprises, administrations, ONG et startups.",
      width: 2172,
      height: 724,
    },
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
    image: "/images/pages/conseil-accompagnement.webp",
    imageSlot: "conseil.accompagnement",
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
};
