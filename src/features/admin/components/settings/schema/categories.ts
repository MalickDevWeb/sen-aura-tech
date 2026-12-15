import { Eye, Tags } from "lucide-react";
import type { BusinessCategory, CategoriesConfig, CategoryScope } from "@/config/system-config";
import type { CollectionDef, SectionDef } from "../types";

const slugify = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const categoryCollection = (scope: CategoryScope, label: string): CollectionDef => ({
  path: `categories.${scope}`,
  itemName: "catégorie",
  addLabel: `Ajouter une catégorie ${label.toLowerCase()}`,
  empty: { title: "Aucune catégorie", text: "Ajoutez une catégorie pour la rendre disponible." },
  reorder: true,
  newItem: () => ({ id: "", label: "", keywords: [], aliases: [], active: true }),
  prepare: (item: BusinessCategory) => ({
    ...item,
    parentId: item.parentId ?? "",
    active: item.active !== false,
    keywords: Array.isArray(item.keywords) ? item.keywords : [],
    aliases: Array.isArray(item.aliases) ? item.aliases : [],
  }),
  prepareSave: (item: BusinessCategory, items: BusinessCategory[]) => {
    const previous = items.find((category) => category.id === item.id);
    const aliases = [
      ...new Set([...(item.aliases ?? []), ...(previous && previous.label !== item.label ? [previous.label] : [])]),
    ].filter((alias) => alias.trim() && alias.trim().toLocaleLowerCase() !== item.label.trim().toLocaleLowerCase());
    let id = item.id || slugify(item.label) || scope;
    let suffix = 2;
    while (items.some((category) => category.id === id && category !== previous)) id = `${scope}-${suffix++}`;
    return { ...item, id, aliases, parentId: item.parentId || undefined };
  },
  summary: (item: BusinessCategory) => ({
    title: item.label || "Sans nom",
    subtitle: item.keywords?.join(", "),
    meta: item.createdByRole ? `Créée par ${item.createdByRole}` : "Catégorie administrateur",
  }),
  flags: [{ key: "active", onLabel: "Activée", offLabel: "Désactivée", icon: Eye, defaultOn: true }],
  fields: [
    { kind: "text", path: "label", label: "Nom affiché", required: true },
    { kind: "toggle", path: "active", label: "Catégorie activée" },
    {
      kind: "select",
      path: "parentId",
      label: "Catégorie parente",
      options: [{ value: "", label: "Aucune — catégorie principale" }],
    },
    { kind: "list", path: "keywords", label: "Mots-clés de recherche", hint: "Un mot-clé par ligne." },
    { kind: "list", path: "aliases", label: "Anciens libellés", hint: "Les anciens libellés restent reconnus." },
  ],
  fieldsFor: (config) => [
    { kind: "text", path: "label", label: "Nom affiché", required: true },
    { kind: "toggle", path: "active", label: "Catégorie activée" },
    {
      kind: "select",
      path: "parentId",
      label: "Catégorie parente",
      options: [
        { value: "", label: "Aucune — catégorie principale" },
        ...config.categories[scope]
          .filter((category) => !category.parentId)
          .map((category) => ({
            value: category.id,
            label: category.label,
          })),
      ],
    },
    { kind: "list", path: "keywords", label: "Mots-clés de recherche", hint: "Un mot-clé par ligne." },
    { kind: "list", path: "aliases", label: "Anciens libellés", hint: "Les anciens libellés restent reconnus." },
  ],
});

export const categoriesSection: SectionDef = {
  id: "categories",
  label: "Catégories métier",
  icon: Tags,
  description: "Gérez les catégories proposées dans les produits, services, formations, projets, devis et partenaires.",
  roots: ["categories"],
  groups: [
    { title: "Produits", collection: categoryCollection("products", "produit") },
    { title: "Prestataires", collection: categoryCollection("providers", "prestataire") },
    { title: "Vendeurs", collection: categoryCollection("vendors", "vendeur") },
    { title: "Support", collection: categoryCollection("support", "support") },
    { title: "Formations", collection: categoryCollection("academy", "formation") },
    { title: "Projets", collection: categoryCollection("projects", "projet") },
    { title: "Types de projet", collection: categoryCollection("projectTypes", "projet") },
    { title: "Demandes de devis", collection: categoryCollection("quoteTypes", "devis") },
    { title: "Partenaires", collection: categoryCollection("partnerTypes", "partenaire") },
  ],
};

export type CategoryAdminConfig = CategoriesConfig;
