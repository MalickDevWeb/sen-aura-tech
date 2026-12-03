/** Paramètres : « 1 semaine = 1 application ». */
import { Eye, Flame, Globe, Star } from "lucide-react";
import type { ShowcaseProgramItem } from "@/config/system-config";
import type { SectionDef } from "../../types";

/* ---------------- Programme « 1 Semaine = 1 Application = 1 Solution » ---------------- */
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

const WEEKLY_STATUSES: ShowcaseProgramItem["status"][] = [
  "LIVRÉ & OPÉRATIONNEL",
  "EN COURS DE SPRINT",
  "PROCHAIN SPRINT",
];

const WEEKLY_COVERS = [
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

const nextWeek = (items: ShowcaseProgramItem[]) =>
  items.length ? Math.max(...items.map((p) => p.weekNumber || 0)) + 1 : 1;

export const weeklySolutionsSection: SectionDef = {
  id: "weekly_solutions",
  label: "1 Semaine = 1 App",
  icon: Flame,
  description: "Programme « 1 Semaine = 1 Application = 1 Solution » présenté sur le site public.",
  roots: ["homeShowcase.weeklySolutions"],
  groups: [
    {
      title: "En-tête de la section",
      toggle: { kind: "toggle", path: "homeShowcase.weeklySolutions.enabled", label: "Afficher sur le site" },
      fields: [
        { kind: "text", path: "homeShowcase.weeklySolutions.eyebrow", label: "Surtitre" },
        { kind: "text", path: "homeShowcase.weeklySolutions.title", label: "Titre" },
        { kind: "textarea", path: "homeShowcase.weeklySolutions.subtitle", label: "Sous-titre", rows: 2 },
      ],
    },
    {
      title: "Solutions du programme",
      description:
        "Seules les solutions actives et publiées sont visibles. Si la liste est vide, le site affiche ses exemples par défaut.",
      collection: {
        path: "homeShowcase.weeklySolutions.items",
        itemName: "solution",
        addLabel: "Ajouter une solution",
        empty: { title: "Aucune solution enregistrée", text: "Créez la première solution du programme." },
        reorder: true,
        dialogSize: "xl",
        flags: [
          { key: "featured", onLabel: "En vedette", offLabel: "", icon: Star, showWhenOn: true },
          { key: "isPublished", onLabel: "Publiée", offLabel: "Brouillon", icon: Globe, defaultOn: true },
          { key: "active", onLabel: "Active", offLabel: "Désactivée", icon: Eye, defaultOn: true },
        ],
        prepare: (p: ShowcaseProgramItem) => ({
          ...p,
          active: p.active !== false,
          isPublished: p.isPublished !== false,
          technologies: Array.isArray(p.technologies) ? p.technologies : [],
        }),
        duplicate: (item: ShowcaseProgramItem, items: ShowcaseProgramItem[]) => ({
          ...item,
          id: `prog-${Date.now()}`,
          weekNumber: nextWeek(items),
          title: `${item.title} (copie)`,
          isPublished: false,
          active: true,
        }),
        newItem: (items: ShowcaseProgramItem[]): ShowcaseProgramItem => ({
          id: `prog-${Date.now()}`,
          weekNumber: nextWeek(items),
          title: "",
          codename: "",
          category: WEEKLY_CATEGORIES[0],
          problemStatement: "",
          solutionDelivered: "",
          technologies: ["React", "TypeScript"],
          durationDays: 7,
          status: "LIVRÉ & OPÉRATIONNEL",
          impactMetric: "",
          demoUrl: "",
          image: WEEKLY_COVERS[0].url,
          githubOpenSource: false,
          active: true,
          isPublished: true,
          featured: false,
        }),
        summary: (p: ShowcaseProgramItem) => ({
          title: p.title,
          subtitle: p.problemStatement || p.codename || p.category,
          image: p.image,
          prefix: `S${p.weekNumber}`,
          meta: p.status,
        }),
        fields: [
          {
            kind: "image",
            path: "image",
            label: "Image de couverture",
            folder: "sen_aura_tech_weekly",
            presets: WEEKLY_COVERS,
            shape: "wide",
          },
          { kind: "text", path: "title", label: "Nom de l'application", required: true },
          { kind: "text", path: "codename", label: "Nom de code" },
          { kind: "number", path: "weekNumber", label: "Semaine n°", min: 1 },
          { kind: "number", path: "durationDays", label: "Durée du sprint", suffix: "jours", min: 1 },
          {
            kind: "select",
            path: "category",
            label: "Catégorie",
            options: WEEKLY_CATEGORIES.map((c) => ({ value: c, label: c })),
          },
          {
            kind: "select",
            path: "status",
            label: "Statut",
            options: WEEKLY_STATUSES.map((s) => ({ value: s, label: s })),
          },
          { kind: "textarea", path: "problemStatement", label: "Problème résolu", rows: 3 },
          { kind: "textarea", path: "solutionDelivered", label: "Solution livrée", rows: 3 },
          { kind: "list", path: "technologies", label: "Technologies", placeholder: "Ex. React" },
          { kind: "text", path: "impactMetric", label: "Chiffre d'impact", placeholder: "Ex. +5 000 usagers" },
          { kind: "text", type: "url", path: "demoUrl", label: "Lien de démonstration", placeholder: "https://…" },
          { kind: "toggle", path: "isPublished", label: "Publiée" },
          { kind: "toggle", path: "active", label: "Active" },
          { kind: "toggle", path: "featured", label: "En vedette" },
          { kind: "toggle", path: "githubOpenSource", label: "Code open source" },
        ],
      },
    },
  ],
};
