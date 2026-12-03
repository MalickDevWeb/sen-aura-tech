import { Cctv, KeyRound, Laptop, Package, Router, Smartphone, Sun } from "lucide-react";
import type { CategoryGroup } from "@/shared/components/catalog";

/** Familles de produits ; la catégorie libre de chaque produit y est rattachée par mots-clés. */
export const PRODUCT_CATEGORIES: CategoryGroup[] = [
  {
    id: "ordinateurs",
    label: "Ordinateurs",
    icon: Laptop,
    keywords: ["ordinat", "laptop", "portable", "informatique", "pc"],
  },
  {
    id: "cameras",
    label: "Caméras & Sécurité",
    icon: Cctv,
    keywords: ["camera", "video", "surveillance", "alarme", "securite"],
  },
  {
    id: "reseaux",
    label: "Réseaux & Serveurs",
    icon: Router,
    keywords: ["reseau", "serveur", "wifi", "starlink", "routeur", "fibre"],
  },
  { id: "solaire", label: "Solaire & Énergie", icon: Sun, keywords: ["solaire", "energie", "onduleur", "batterie"] },
  {
    id: "telephonie",
    label: "Téléphonie & Tablettes",
    icon: Smartphone,
    keywords: ["telephon", "tablette", "smartphone", "mobile"],
  },
  { id: "logiciels", label: "Logiciels & Licences", icon: KeyRound, keywords: ["logiciel", "licence"] },
  { id: "accessoires", label: "Accessoires", icon: Package },
];

export const PRODUCT_SORTS = [
  { value: "featured", label: "Pertinence" },
  { value: "price-asc", label: "Prix croissant" },
  { value: "price-desc", label: "Prix décroissant" },
  { value: "stock", label: "Disponibilité" },
];

export const DELIVERY_CITIES = [
  { value: "Dakar", label: "Dakar — livraison 24 h (2 000 FCFA)" },
  { value: "Thiès", label: "Thiès — livraison 24 h (3 000 FCFA)" },
  { value: "Saint-Louis", label: "Saint-Louis — livraison 48 h (4 000 FCFA)" },
  { value: "Autre région", label: "Autre région (5 000 FCFA)" },
];
