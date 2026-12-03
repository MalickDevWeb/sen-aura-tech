/** Vitrine de l'accueil : onglets « Bandeau d'accueil » et « Témoignages ». */
import { Eye } from "lucide-react";
import type { TestimonialItem } from "@/config/system-config";
import type { SectionTab } from "../../types";
import { NOT_SHOWN, stat } from "./home-helpers";

export const heroTab: SectionTab = {
  id: "hero",
  label: "Bandeau d'accueil",
  groups: [
    {
      title: "Titre, sous-titre et photo",
      description: "Affichés en haut de la page d'accueil (le titre est suivi de « SEN AURA TECH »).",
      fields: [
        {
          kind: "text",
          path: "homeShowcase.hero.mainTitleLine1",
          label: "Début du titre",
          wide: true,
          hint: "Vide : le titre par défaut est utilisé.",
        },
        { kind: "textarea", path: "homeShowcase.hero.subtitle", label: "Sous-titre", rows: 2, wide: true },
        {
          kind: "image",
          path: "homeShowcase.hero.imageUrl",
          label: "Photo du bandeau",
          folder: "sen_aura_tech_showcase",
          shape: "wide",
          hint: "Vide : photo de Dakar par défaut. Format paysage (au moins 1600 px de large), sujet placé à droite.",
        },
      ],
    },
    {
      title: "Autres textes du bandeau",
      description: "Ces textes ne sont plus affichés (boutons fixés sur la page).",
      note: NOT_SHOWN,
      fields: [
        { kind: "text", path: "homeShowcase.hero.badgeText", label: "Badge", wide: true },
        { kind: "text", path: "homeShowcase.hero.quoteButtonText", label: "Bouton devis" },
        { kind: "text", path: "homeShowcase.hero.aiButtonText", label: "Bouton assistant IA" },
      ],
    },
    {
      title: "Chiffres clés",
      description:
        "Affichés sous le titre de l'accueil. N'indiquez que des chiffres vérifiables ; laissez vide pour masquer un chiffre.",
      fields: [...stat("projects", 1), ...stat("pros", 2), ...stat("students", 3), ...stat("satisfaction", 4)],
    },
  ],
};

export const testimonialsTab: SectionTab = {
  id: "testimonials",
  label: "Témoignages",
  groups: [
    {
      title: "Section « avis clients »",
      description:
        "Affichée sur l'accueil seulement si au moins un témoignage actif existe. N'ajoutez que de vrais avis, avec l'accord du client.",
      toggle: { kind: "toggle", path: "homeShowcase.testimonials.enabled", label: "Afficher sur le site" },
      fields: [{ kind: "text", path: "homeShowcase.testimonials.title", label: "Titre de la section", wide: true }],
    },
    {
      title: "Témoignages",
      collection: {
        path: "homeShowcase.testimonials.items",
        itemName: "témoignage",
        addLabel: "Ajouter un témoignage",
        empty: { title: "Aucun témoignage", text: "La section reste masquée tant que la liste est vide." },
        reorder: true,
        flags: [{ key: "active", onLabel: "Publié", offLabel: "Masqué", icon: Eye, defaultOn: true }],
        newItem: (): TestimonialItem => ({
          id: `tm-${Date.now()}`,
          name: "",
          role: "",
          quote: "",
          avatar: "",
          active: true,
        }),
        summary: (t: TestimonialItem) => ({
          title: t.name || "Sans nom",
          subtitle: t.quote,
          image: t.avatar || undefined,
          meta: t.role,
        }),
        fields: [
          { kind: "text", path: "name", label: "Nom du client", required: true },
          { kind: "text", path: "role", label: "Fonction et entreprise", hint: "Ex. Gérante, Boutique Ndar" },
          { kind: "textarea", path: "quote", label: "Témoignage", rows: 4, required: true },
          { kind: "image", path: "avatar", label: "Photo (facultatif)", folder: "sen_aura_tech_showcase" },
        ],
      },
    },
  ],
};
