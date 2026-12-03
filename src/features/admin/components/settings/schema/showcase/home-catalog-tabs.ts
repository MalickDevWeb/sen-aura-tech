/** Vitrine de l'accueil : anciens onglets catalogue (Pros, Boutique, Academy), non affichés actuellement. */
import type { ShowcaseCourseItem, ShowcaseProItem, ShowcaseProductItem } from "@/config/system-config";
import type { SectionTab } from "../../types";
import { blockHeader } from "./home-helpers";

export const prosTab: SectionTab = {
  id: "pros",
  label: "Pros",
  groups: [
    blockHeader("homeShowcase.marketplacePros", { viewAll: true }),
    {
      title: "Professionnels mis en avant",
      collection: {
        path: "homeShowcase.marketplacePros.items",
        itemName: "professionnel",
        addLabel: "Ajouter un professionnel",
        empty: { title: "Aucun professionnel en vitrine" },
        newItem: () => ({
          id: `pro-${Date.now()}`,
          fullName: "",
          category: "",
          region: "Dakar",
          avatar: "",
          rating: 5,
          reviewsCount: 0,
          verified: true,
          bio: "",
          phone: "",
          hourlyRateFCFA: 0,
        }),
        summary: (p: ShowcaseProItem) => ({
          title: p.fullName,
          subtitle: [p.category, p.region].filter(Boolean).join(" · "),
          image: p.avatar,
        }),
        fields: [
          { kind: "image", path: "avatar", label: "Photo", folder: "sen_aura_tech_showcase" },
          { kind: "text", path: "fullName", label: "Nom et prénom", required: true },
          { kind: "text", path: "category", label: "Spécialité" },
          { kind: "text", path: "region", label: "Ville / région" },
          { kind: "text", type: "tel", path: "phone", label: "Téléphone / WhatsApp" },
          { kind: "number", path: "rating", label: "Note", suffix: "/ 5", min: 0, max: 5, step: 0.1 },
          { kind: "number", path: "reviewsCount", label: "Nombre d'avis", min: 0 },
          { kind: "number", path: "hourlyRateFCFA", label: "Tarif horaire", suffix: "FCFA", min: 0 },
          { kind: "toggle", path: "verified", label: "Profil vérifié" },
          { kind: "textarea", path: "bio", label: "Présentation", rows: 3 },
        ],
      },
    },
  ],
};

export const boutiqueTab: SectionTab = {
  id: "boutique",
  label: "Boutique",
  groups: [
    blockHeader("homeShowcase.boutique", { viewAll: true }),
    {
      title: "Produits mis en avant",
      collection: {
        path: "homeShowcase.boutique.items",
        itemName: "produit",
        addLabel: "Ajouter un produit",
        empty: { title: "Aucun produit en vitrine" },
        newItem: () => ({
          id: `prod-${Date.now()}`,
          name: "",
          brand: "",
          category: "",
          priceFCFA: 0,
          stock: 0,
          image: "",
        }),
        summary: (p: ShowcaseProductItem) => ({
          title: p.name,
          subtitle: [p.brand, p.category, `${Number(p.priceFCFA || 0).toLocaleString("fr-FR")} FCFA`]
            .filter(Boolean)
            .join(" · "),
          image: p.image,
        }),
        fields: [
          { kind: "image", path: "image", label: "Image", folder: "sen_aura_tech_showcase" },
          { kind: "text", path: "name", label: "Nom du produit", required: true, wide: true },
          { kind: "text", path: "brand", label: "Marque" },
          { kind: "text", path: "category", label: "Catégorie" },
          { kind: "number", path: "priceFCFA", label: "Prix", suffix: "FCFA", min: 0 },
          { kind: "number", path: "stock", label: "Stock", min: 0 },
        ],
      },
    },
  ],
};

export const academyTab: SectionTab = {
  id: "academy",
  label: "Academy",
  groups: [
    blockHeader("homeShowcase.academy", { subtitle: true }),
    {
      title: "Formations mises en avant",
      collection: {
        path: "homeShowcase.academy.items",
        itemName: "formation",
        addLabel: "Ajouter une formation",
        empty: { title: "Aucune formation en vitrine" },
        newItem: () => ({ id: `course-${Date.now()}`, title: "", category: "", priceFCFA: 0, thumbnail: "" }),
        summary: (c: ShowcaseCourseItem) => ({
          title: c.title,
          subtitle: [c.category, `${Number(c.priceFCFA || 0).toLocaleString("fr-FR")} FCFA`]
            .filter(Boolean)
            .join(" · "),
          image: c.thumbnail,
        }),
        fields: [
          { kind: "image", path: "thumbnail", label: "Miniature", folder: "sen_aura_tech_showcase", shape: "wide" },
          { kind: "text", path: "title", label: "Titre de la formation", required: true, wide: true },
          { kind: "text", path: "category", label: "Catégorie" },
          { kind: "number", path: "priceFCFA", label: "Prix", suffix: "FCFA", min: 0 },
        ],
      },
    },
  ],
};
