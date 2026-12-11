import { Eye, Flame, Globe, Star } from "lucide-react";
import type { ShowcaseProgramItem, SystemConfig } from "@/config/system-config";
import { PROJECT_TYPE_LABELS, uniqueProjectSlug } from "@/config/system-config/project-utils";
import type { CollectionDef } from "../../types";
import { WEEKLY_COVERS, WEEKLY_PROJECT_FIELDS, weeklyProjectFieldsFor } from "./weekly-project-fields";

const nextWeek = (items: ShowcaseProgramItem[]) =>
  items.length ? Math.max(...items.map((project) => project.weekNumber || 0)) + 1 : 1;

const newProject = (items: ShowcaseProgramItem[]): ShowcaseProgramItem => ({
  id: `prog-${Date.now()}`,
  slug: "",
  weekNumber: nextWeek(items),
  title: "",
  codename: "",
  type: "APPLICATION",
  category: "",
  summary: "",
  problemStatement: "",
  solutionDelivered: "",
  technologies: ["React", "TypeScript"],
  durationDays: 7,
  status: "LIVRÉ & OPÉRATIONNEL",
  impactMetric: "",
  demoUrl: "",
  videoUrl: "",
  appUrl: "",
  websiteUrl: "",
  githubUrl: "",
  gallery: [],
  donationGoalFCFA: 0,
  image: WEEKLY_COVERS[0].url,
  githubOpenSource: false,
  active: true,
  isPublished: true,
  featured: false,
});

export const weeklyProjectsCollection: CollectionDef = {
  path: "homeShowcase.weeklySolutions.items",
  itemName: "projet",
  addLabel: "Ajouter un projet",
  empty: { title: "Aucun projet enregistré", text: "Ajoutez le premier projet de l'équipe." },
  reorder: true,
  dialogSize: "xl",
  flags: [
    { key: "featured", onLabel: "En vedette", offLabel: "", icon: Star, showWhenOn: true },
    { key: "isPublished", onLabel: "Publiée", offLabel: "Brouillon", icon: Globe, defaultOn: true },
    { key: "active", onLabel: "Active", offLabel: "Désactivée", icon: Eye, defaultOn: true },
  ],
  prepare: (item: ShowcaseProgramItem) => ({
    ...item,
    active: item.active !== false,
    isPublished: item.isPublished !== false,
    type: item.type ?? "APPLICATION",
    technologies: Array.isArray(item.technologies) ? item.technologies : [],
    gallery: Array.isArray(item.gallery) ? item.gallery : [],
  }),
  prepareSave: (item: ShowcaseProgramItem, items: ShowcaseProgramItem[]) => ({
    ...item,
    slug: uniqueProjectSlug(item, items),
  }),
  duplicate: (item: ShowcaseProgramItem, items: ShowcaseProgramItem[]) => {
    const copy = {
      ...item,
      id: `prog-${Date.now()}`,
      weekNumber: nextWeek(items),
      title: `${item.title} (copie)`,
      slug: "",
      isPublished: false,
      active: true,
    };
    return { ...copy, slug: uniqueProjectSlug(copy, items) };
  },
  newItem: newProject,
  newItemFor: (items: ShowcaseProgramItem[], config: SystemConfig) => ({
    ...newProject(items),
    type: config.categories.projectTypes[0]?.id ?? "",
    category: config.categories.projects[0]?.label ?? "",
  }),
  summary: (item: ShowcaseProgramItem) => ({
    title: item.title,
    subtitle: item.summary || item.problemStatement || item.codename || item.category,
    image: item.image,
    meta: PROJECT_TYPE_LABELS[item.type ?? "APPLICATION"] ?? item.type ?? item.status,
  }),
  fields: WEEKLY_PROJECT_FIELDS,
  fieldsFor: weeklyProjectFieldsFor,
};
