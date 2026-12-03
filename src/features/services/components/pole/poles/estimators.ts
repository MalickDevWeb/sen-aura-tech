/** Pôles : estimateurs de prix (applications, caméras, solaire, diagnostic). */
import { Cloud } from "lucide-react";
import type { EstimatorValues, PoleEstimator } from "./types";

const num = (v: EstimatorValues[string]) => Number(v) || 0;
const str = (v: EstimatorValues[string]) => String(v ?? "");
const list = (v: EstimatorValues[string]) => (Array.isArray(v) ? v : []);

/* ---------------- Solutions Numériques ---------------- */

const APP_BASE: Record<string, { price: number; label: string; weeks: string }> = {
  WEB: { price: 400000, label: "Site / plateforme web", weeks: "4 à 6 semaines" },
  MOBILE: { price: 650000, label: "Application mobile", weeks: "6 à 8 semaines" },
  ERP: { price: 950000, label: "ERP / CRM sur mesure", weeks: "8 à 12 semaines" },
  AI: { price: 800000, label: "Agent IA / chatbot", weeks: "4 à 8 semaines" },
  DEVOPS: { price: 500000, label: "Cloud & DevOps", weeks: "3 à 5 semaines" },
  CYBER: { price: 600000, label: "Audit de sécurité", weeks: "2 à 4 semaines" },
};

export const solutionsEstimator: PoleEstimator = {
  id: "projet",
  label: "Projet logiciel",
  title: "Estimez votre projet",
  subtitle: "Choisissez le type de projet, les modules et le niveau de support : l'estimation se met à jour en direct.",
  fields: [
    {
      kind: "choice",
      id: "type",
      label: "Type de projet",
      options: Object.entries(APP_BASE).map(([value, b]) => ({ value, label: b.label })),
    },
    {
      kind: "multi",
      id: "modules",
      label: "Modules et fonctionnalités",
      options: [
        "Paiement Wave & Orange Money",
        "Espace client / authentification",
        "Tableau de bord & statistiques",
        "Application mobile associée",
        "Assistant IA intégré",
        "Multilingue (FR / EN / Wolof)",
        "Intégration ERP / API tierce",
        "Hébergement & sauvegardes",
      ],
    },
    {
      kind: "choice",
      id: "sla",
      label: "Support après livraison",
      options: [
        { value: "STANDARD", label: "Standard", hint: "5j/7 · réponse sous 24 h" },
        { value: "H24", label: "Entreprise 24/7", hint: "Astreinte · intervention 2 h" },
      ],
    },
  ],
  initial: {
    type: "WEB",
    modules: ["Paiement Wave & Orange Money", "Espace client / authentification"],
    sla: "STANDARD",
  },
  compute: (v, fmt) => {
    const base = APP_BASE[str(v.type)] ?? APP_BASE.WEB;
    const modules = list(v.modules);
    const sla = str(v.sla) === "H24";
    const total = base.price + modules.length * 120000 + (sla ? 250000 : 0);
    return {
      amountFcfa: total,
      lines: [
        { label: "Délai indicatif", value: base.weeks },
        { label: "Garantie après livraison", value: "6 mois incluse" },
        { label: "Acompte (30 %)", value: fmt(total * 0.3) },
      ],
      quoteTitle: `${base.label} — ${modules.length} module(s), support ${sla ? "24/7" : "standard"} (estimation ${fmt(total)})`,
    };
  },
  resultLabel: "Estimation HT",
  cta: "Demander ce devis",
};

/* ---------------- Infrastructures Tech ---------------- */

const CAM_TYPES: Record<string, { price: number; label: string }> = {
  IP_FULL_HD: { price: 35000, label: "IP Full HD vision nocturne" },
  IP_4K_PTZ: { price: 110000, label: "IP 4K motorisée (PTZ)" },
  ANALOG: { price: 22000, label: "HD analogique (économique)" },
};

export const cameraEstimator: PoleEstimator = {
  id: "video",
  label: "Vidéosurveillance",
  title: "Estimez votre installation de caméras",
  subtitle: "Matériel, câblage, enregistreur, disque dur et configuration de l'application mobile compris.",
  fields: [
    { kind: "range", id: "count", label: "Nombre de caméras", min: 2, max: 32, unit: "caméras" },
    {
      kind: "choice",
      id: "camType",
      label: "Type de caméras",
      options: Object.entries(CAM_TYPES).map(([value, c]) => ({ value, label: c.label })),
    },
    {
      kind: "choice",
      id: "days",
      label: "Durée d'enregistrement",
      options: [
        { value: "15", label: "15 jours" },
        { value: "30", label: "30 jours", hint: "Recommandé" },
        { value: "60", label: "60 jours" },
      ],
    },
  ],
  initial: { count: 4, camType: "IP_FULL_HD", days: "30" },
  compute: (v, fmt) => {
    const count = num(v.count);
    const cam = CAM_TYPES[str(v.camType)] ?? CAM_TYPES.IP_FULL_HD;
    const nvr = count <= 8 ? 85000 : 160000;
    const hdd = num(v.days) > 15 ? 90000 : 50000;
    const cabling = count * 12000;
    const total = count * cam.price + cabling + nvr + hdd + 25000;
    return {
      amountFcfa: total,
      lines: [
        { label: `${count} caméras ${cam.label}`, value: fmt(count * cam.price) },
        { label: "Câblage Cat6 & pose", value: fmt(cabling) },
        { label: `Enregistreur ${count <= 8 ? "8" : "16/32"} voies + disque dur`, value: fmt(nvr + hdd) },
        { label: "Configuration appli mobile", value: fmt(25000) },
      ],
      quoteTitle: `Vidéosurveillance — ${count} caméras ${cam.label}, ${num(v.days)} jours d'enregistrement (estimation ${fmt(total)})`,
    };
  },
  resultLabel: "Estimation matériel & pose",
  cta: "Demander ce devis",
};

export const solarEstimator: PoleEstimator = {
  id: "solaire",
  label: "Énergie solaire",
  title: "Dimensionnez votre installation solaire",
  subtitle: "Indiquez la puissance de vos appareils et l'autonomie souhaitée sans soleil.",
  fields: [
    {
      kind: "range",
      id: "power",
      label: "Puissance des appareils",
      min: 500,
      max: 10000,
      step: 250,
      unit: "W",
      hint: "2 500 W ≈ réfrigérateur + climatiseur + TV + éclairage LED + ordinateurs",
    },
    { kind: "range", id: "hours", label: "Autonomie sur batteries", min: 4, max: 24, unit: "h" },
  ],
  initial: { power: 2500, hours: 12 },
  compute: (v, fmt) => {
    const power = num(v.power);
    const wh = power * num(v.hours);
    const panels = Math.ceil(wh / (550 * 5));
    const kva = Math.ceil((power * 1.3) / 1000);
    const batteries = Math.ceil(wh / (48 * 100 * 0.8));
    const total = panels * 110000 + kva * 250000 + batteries * 650000 + 300000;
    return {
      amountFcfa: total,
      lines: [
        { label: "Panneaux 550 W", value: `${panels}` },
        { label: "Onduleur hybride", value: `${kva} kVA` },
        { label: "Batteries lithium 48 V", value: `${batteries}` },
      ],
      quoteTitle: `Installation solaire — ${power} W, ${num(v.hours)} h d'autonomie, onduleur ${kva} kVA (estimation ${fmt(total)})`,
    };
  },
  resultLabel: "Estimation globale posée",
  cta: "Demander ce devis",
};

/* ---------------- Conseil & Ingénierie ---------------- */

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
