import type { ShowcaseProgramItem } from "@/config/system-config";
import type { FieldDef } from "../../types";

export const WEEKLY_CATEGORIES = [
  "Santé & Citoyen",
  "E-Commerce & FinTech",
  "Artisanat & Services",
  "IA & Automatisation",
  "AgriTech & Logistique",
  "Éducation & EdTech",
  "Sécurité & IoT",
  "Immobilier & Cadastre",
  "Transport & Mobilité",
];

export const PROJECT_TYPES = [
  { value: "FAR", label: "FAR" },
  { value: "APPLICATION", label: "Application" },
  { value: "FORMATION", label: "Formation" },
  { value: "EDUCATION", label: "Éducation" },
  { value: "AUTRE", label: "Autre" },
];

const WEEKLY_STATUSES: ShowcaseProgramItem["status"][] = [
  "LIVRÉ & OPÉRATIONNEL",
  "EN COURS DE SPRINT",
  "PROCHAIN SPRINT",
];

export const WEEKLY_COVERS = [
  {
    label: "Santé / Pharma",
    url: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=800&auto=format&fit=crop&q=80",
  },
  {
    label: "Artisans / Services",
    url: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=800&auto=format&fit=crop&q=80",
  },
  {
    label: "AgriTech & Météo",
    url: "https://images.unsplash.com/photo-1592982537447-7440770cbfc9?w=800&auto=format&fit=crop&q=80",
  },
  {
    label: "Code & Campus",
    url: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=80",
  },
];

export const WEEKLY_PROJECT_FIELDS: FieldDef[] = [
  {
    kind: "image",
    path: "image",
    label: "Image de couverture",
    folder: "sen_aura_tech_weekly",
    presets: WEEKLY_COVERS,
    shape: "wide",
  },
  { kind: "text", path: "title", label: "Titre du projet", required: true },
  { kind: "select", path: "type", label: "Type de projet", required: true, options: PROJECT_TYPES },
  {
    kind: "select",
    path: "category",
    label: "Catégorie",
    required: true,
    options: WEEKLY_CATEGORIES.map((category) => ({ value: category, label: category })),
  },
  { kind: "textarea", path: "summary", label: "Description courte", rows: 2, wide: true },
  { kind: "text", path: "codename", label: "Nom de code" },
  { kind: "number", path: "weekNumber", label: "Semaine n°", min: 1 },
  { kind: "number", path: "durationDays", label: "Durée du sprint", suffix: "jours", min: 1 },
  {
    kind: "select",
    path: "status",
    label: "Statut",
    options: WEEKLY_STATUSES.map((status) => ({ value: status, label: status })),
  },
  { kind: "textarea", path: "problemStatement", label: "Problème résolu", rows: 3 },
  { kind: "textarea", path: "solutionDelivered", label: "Solution livrée", rows: 3 },
  { kind: "list", path: "technologies", label: "Technologies", placeholder: "Ex. React" },
  { kind: "text", path: "impactMetric", label: "Chiffre d'impact", placeholder: "Ex. +5 000 usagers" },
  {
    kind: "images",
    path: "gallery",
    label: "Galerie photos (optionnel)",
    hint: "Les photos sont importées dans Cloudinary. Vous pouvez les réordonner.",
    folder: "sen_aura_tech_projects",
    maxItems: 8,
  },
  {
    kind: "text",
    type: "url",
    httpsOnly: true,
    path: "videoUrl",
    label: "Vidéo de démonstration (optionnel)",
    placeholder: "https://youtube.com/…",
  },
  {
    kind: "text",
    type: "url",
    httpsOnly: true,
    path: "demoUrl",
    label: "Lien de démonstration (optionnel)",
    placeholder: "https://…",
  },
  {
    kind: "text",
    type: "url",
    httpsOnly: true,
    path: "appUrl",
    label: "Lien de l'application (optionnel)",
    placeholder: "https://…",
  },
  {
    kind: "text",
    type: "url",
    httpsOnly: true,
    path: "websiteUrl",
    label: "Lien du site web (optionnel)",
    placeholder: "https://…",
  },
  {
    kind: "text",
    type: "url",
    httpsOnly: true,
    path: "githubUrl",
    label: "Lien GitHub (optionnel)",
    placeholder: "https://github.com/…",
  },
  {
    kind: "number",
    path: "donationGoalFCFA",
    label: "Objectif de dons pour ce projet (optionnel)",
    min: 0,
    max: 1_000_000_000,
    suffix: "FCFA",
  },
  { kind: "toggle", path: "isPublished", label: "Publiée" },
  { kind: "toggle", path: "active", label: "Active" },
  { kind: "toggle", path: "featured", label: "En vedette" },
  { kind: "toggle", path: "githubOpenSource", label: "Code open source" },
];
