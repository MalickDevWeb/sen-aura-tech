/** Pôles : estimateur du pôle Conseil & Ingénierie (diagnostic). */
import { str } from "./estimator-helpers";
import type { PoleEstimator } from "./types";

const NEEDS: Record<string, { label: string; mission: string; weeks: [number, number] }> = {
  GED: {
    label: "Dématérialisation & GED",
    mission: "Audit des flux documentaires, choix de la GED, plan de numérisation",
    weeks: [6, 10],
  },
  SDSI: {
    label: "Schéma directeur (SDSI)",
    mission: "État des lieux du SI, cible à 3 ans, feuille de route chiffrée",
    weeks: [8, 12],
  },
  SECU: {
    label: "Sécurité & conformité",
    mission: "Audit sécurité SI, analyse des risques, plan de remédiation",
    weeks: [3, 6],
  },
  ME: {
    label: "Suivi-évaluation (M&E)",
    mission: "Cadre logique, indicateurs, outil de collecte et tableaux de bord",
    weeks: [4, 8],
  },
  PROJET: {
    label: "Pilotage de projet (PMO)",
    mission: "Cadrage, planning, gouvernance et suivi des livrables",
    weeks: [4, 12],
  },
};

const MATURITY: Record<string, { label: string; factor: number; first: string }> = {
  LOW: { label: "Processus surtout papier", factor: 1.3, first: "Cartographie des processus et quick wins numériques" },
  MID: {
    label: "Outils bureautiques isolés",
    factor: 1,
    first: "Centralisation des données et choix des outils cibles",
  },
  HIGH: {
    label: "ERP / logiciels en place",
    factor: 0.8,
    first: "Optimisation, intégration et sécurisation de l'existant",
  },
};

export const diagnosticEstimator: PoleEstimator = {
  id: "diagnostic",
  label: "Diagnostic",
  title: "Pré-diagnostic de votre besoin",
  subtitle: "Trois questions pour cadrer la mission ; un consultant vous rappelle pour affiner gratuitement.",
  fields: [
    {
      kind: "choice",
      id: "org",
      label: "Type d'organisation",
      options: [
        { value: "PME / entreprise privée", label: "PME / entreprise" },
        { value: "Administration / ministère", label: "Administration" },
        { value: "ONG / organisation internationale", label: "ONG / bailleur" },
        { value: "Collectivité territoriale", label: "Collectivité" },
      ],
    },
    {
      kind: "choice",
      id: "maturity",
      label: "Maturité numérique actuelle",
      options: Object.entries(MATURITY).map(([value, m]) => ({ value, label: m.label })),
    },
    {
      kind: "choice",
      id: "need",
      label: "Objectif prioritaire",
      options: Object.entries(NEEDS).map(([value, n]) => ({ value, label: n.label })),
    },
  ],
  initial: { org: "PME / entreprise privée", maturity: "MID", need: "GED" },
  compute: (v) => {
    const need = NEEDS[str(v.need)] ?? NEEDS.GED;
    const m = MATURITY[str(v.maturity)] ?? MATURITY.MID;
    const [a, b] = need.weeks.map((w) => Math.round(w * m.factor));
    return {
      lines: [
        { label: "Mission conseillée", value: need.mission },
        { label: "Première étape", value: m.first },
        { label: "Durée indicative", value: `${a} à ${b} semaines` },
      ],
      quoteTitle: `Diagnostic conseil — ${str(v.org)}, ${m.label.toLowerCase()}, objectif : ${need.label}`,
    };
  },
  resultLabel: "Orientation proposée",
  cta: "Être rappelé par un consultant",
};
