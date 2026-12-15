import { Package } from "lucide-react";
import type { CategoryGroup } from "@/shared/components/catalog";

export type CategoryScope =
  | "products"
  | "providers"
  | "vendors"
  | "support"
  | "academy"
  | "projects"
  | "projectTypes"
  | "quoteTypes"
  | "partnerTypes";

export interface BusinessCategory extends Omit<CategoryGroup, "icon"> {
  aliases?: string[];
  parentId?: string;
  active?: boolean;
  createdByUserId?: string;
  createdByRole?: "VENDEUR" | "FORMATEUR" | "ADMIN";
  createdAt?: string;
}

export type CategoriesConfig = Record<CategoryScope, BusinessCategory[]>;

const categories = (items: Array<[string, string, string[]?]>): BusinessCategory[] =>
  items.map(([id, label, keywords]) => ({ id, label, ...(keywords ? { keywords } : {}) }));

export const DEFAULT_CATEGORIES: CategoriesConfig = {
  products: categories([
    ["ordinateurs", "Ordinateurs", ["ordinateur", "laptop", "portable", "informatique", "pc"]],
    ["cameras", "Caméras & Sécurité", ["camera", "vidéo", "surveillance", "alarme", "sécurité"]],
    ["reseaux", "Réseaux & Serveurs", ["réseau", "serveur", "wifi", "starlink", "routeur", "fibre"]],
    ["solaire", "Solaire & Énergie", ["solaire", "énergie", "onduleur", "batterie"]],
    ["telephonie", "Téléphonie & Tablettes", ["téléphone", "tablette", "smartphone", "mobile"]],
    ["logiciels", "Logiciels & Licences", ["logiciel", "licence"]],
    ["accessoires", "Accessoires"],
  ]),
  providers: categories([
    ["tailleur", "Tailleur", ["couture", "tailleur", "confection"]],
    ["reseau-fibre", "Réseau & Fibre"],
    ["videosurveillance", "Vidéosurveillance"],
    ["electricite", "Électricité"],
    ["developpement-software", "Développement Software"],
    ["plomberie", "Plomberie"],
    ["climatisation", "Climatisation"],
    ["mecanique-auto", "Mécanique Auto"],
    ["comptabilite", "Comptabilité"],
    ["droit-juridique", "Droit / Juridique"],
    ["architecture", "Architecture"],
  ]),
  vendors: categories([
    ["solaire", "Kits Solaires & Onduleurs Hybrides"],
    ["telecom", "Équipements Fibre Optique & Télécoms"],
    ["securite", "Caméras CCTV & Sécurité Électronique"],
    ["informatique", "Matériel Informatique & Réseau"],
    ["outillage", "Outillage Spécialisé & Mesure"],
    ["batteries", "Batteries Lithium LiFePO4 & Stockage"],
  ]),
  support: categories([
    ["devis-projets", "Devis & projets"],
    ["commande-livraison", "Commande & livraison"],
    ["intervention-technicien", "Intervention d'un technicien"],
    ["formation-academy", "Formation Academy"],
    ["facturation-paiement", "Facturation & paiement"],
    ["compte-securite", "Compte & sécurité"],
    ["autre-demande", "Autre demande"],
  ]),
  academy: categories([
    ["dev", "Développement", ["web", "mobile", "informatique", "logiciel", "code", "cloud"]],
    ["ia", "IA & Data", ["intelligence", "data", "machine learning"]],
    ["reseaux", "Réseaux & Sécurité", ["réseau", "cyber", "infrastructure", "télécom"]],
    ["gestion", "Gestion de projet", ["gestion", "projet", "entrepreneuriat", "management"]],
    ["autres", "Autres"],
  ]),
  projects: categories([
    ["sante-citoyen", "Santé & Citoyen"],
    ["ecommerce-fintech", "E-Commerce & FinTech"],
    ["artisanat-services", "Artisanat & Services"],
    ["ia-automatisation", "IA & Automatisation"],
    ["agritech-logistique", "AgriTech & Logistique"],
    ["education-edtech", "Éducation & EdTech"],
    ["securite-iot", "Sécurité & IoT"],
    ["immobilier-cadastre", "Immobilier & Cadastre"],
    ["transport-mobilite", "Transport & Mobilité"],
  ]),
  projectTypes: categories([
    ["FAR", "Projet FAR"],
    ["APPLICATION", "Application"],
    ["FORMATION", "Formation"],
    ["EDUCATION", "Éducation"],
    ["AUTRE", "Autre"],
  ]),
  quoteTypes: categories([
    ["creation-projet", "Création / Nouveau Projet"],
    ["refonte-evolution", "Refonte & Évolution"],
    ["maintenance-audit", "Maintenance & Audit"],
    ["deploiement-cle-en-main", "Déploiement Clé en Main"],
  ]),
  partnerTypes: categories([
    ["technologique", "Partenaire technologique"],
    ["institution", "Institution"],
    ["client-reference", "Client de référence"],
    ["formation-universite", "Formation & université"],
    ["revendeur-integrateur", "Revendeur / intégrateur"],
    ["media-communaute", "Média & communauté"],
  ]),
};

export const categoryOptions = (items: BusinessCategory[], current?: string) => {
  const options = items.filter((category) => category.active !== false).map(({ label }) => ({ value: label, label }));
  return current && !options.some((option) => option.value === current)
    ? [{ value: current, label: current }, ...options]
    : options;
};

export const topLevelCategories = (items: BusinessCategory[]) => items.filter((category) => !category.parentId);

export const activeCategories = (items: BusinessCategory[]) => items.filter((category) => category.active !== false);

export const childCategories = (items: BusinessCategory[], parentId: string) =>
  items.filter((category) => category.parentId === parentId);

export const hierarchicalCategoryOptions = (items: BusinessCategory[], current?: string) => {
  const options = topLevelCategories(items).flatMap((parent) => {
    const children = childCategories(items, parent.id);
    return children.length
      ? children.map((child) => ({ value: child.label, label: `${parent.label} — ${child.label}` }))
      : [{ value: parent.label, label: parent.label }];
  });
  const uncategorized = items
    .filter(
      (category) => category.parentId && !topLevelCategories(items).some((parent) => parent.id === category.parentId),
    )
    .map((category) => ({ value: category.label, label: category.label }));
  const combined = [...options, ...uncategorized];
  return current && !combined.some((option) => option.value === current)
    ? [{ value: current, label: current }, ...combined]
    : combined;
};

export const categoryGroups = (items: BusinessCategory[]): CategoryGroup[] =>
  items.map(({ id, label, keywords, aliases }) => {
    const allKeywords = [label, ...(keywords ?? []), ...(aliases ?? [])];
    return { id, label, keywords: allKeywords.length ? allKeywords : undefined, icon: Package };
  });
