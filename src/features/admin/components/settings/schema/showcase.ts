/** Sections « Site public » : Vitrine d'accueil (4 onglets) et programme « 1 Semaine = 1 App ». */
import { Eye, Flame, LayoutTemplate, Globe, Star } from "lucide-react";
import type { ShowcaseCourseItem, ShowcaseProItem, ShowcaseProductItem, ShowcaseProgramItem, TestimonialItem } from "@/config/system-config";
import type { GroupDef, GroupNote, SectionDef } from "../types";

const NOT_SHOWN: GroupNote = { badge: "Non affiché actuellement" };
const NOT_SHOWN_LIST: GroupNote = {
  badge: "Non affiché actuellement",
  text: "Cette section n'apparaît plus sur la page d'accueil. Les éléments de cette liste ne sont pas conservés après rechargement : les catalogues se gèrent depuis les onglets Pros, Boutique et Academy du tableau de bord.",
};

/** En-tête commun des anciennes sections de l'accueil (pros, boutique, academy). */
const blockHeader = (root: string, opts: { viewAll?: boolean; subtitle?: boolean }): GroupDef => ({
  title: "En-tête de la section",
  note: NOT_SHOWN_LIST,
  toggle: { kind: "toggle", path: `${root}.enabled`, label: "Section active" },
  fields: [
    { kind: "text", path: `${root}.eyebrow`, label: "Surtitre" },
    { kind: "text", path: `${root}.title`, label: "Titre" },
    ...(opts.viewAll ? [{ kind: "text" as const, path: `${root}.viewAllText`, label: "Texte du bouton « Tout voir »" }] : []),
    ...(opts.subtitle ? [{ kind: "textarea" as const, path: `${root}.subtitle`, label: "Sous-titre", rows: 2 }] : []),
  ],
});

const stat = (key: string, n: number) => [
  { kind: "text" as const, path: `homeShowcase.hero.stats.${key}Value`, label: `Chiffre ${n} — valeur`, hint: "Vide : ce chiffre n'est pas affiché." },
  { kind: "text" as const, path: `homeShowcase.hero.stats.${key}Label`, label: `Chiffre ${n} — libellé` },
];

export const showcaseSection: SectionDef = {
  id: "showcase",
  label: "Vitrine d'accueil",
  icon: LayoutTemplate,
  description: "Page d'accueil : le début du titre principal, les chiffres clés et les témoignages sont repris par le site.",
  roots: ["homeShowcase.hero", "homeShowcase.testimonials", "homeShowcase.marketplacePros", "homeShowcase.boutique", "homeShowcase.academy"],
  tabs: [
    {
      id: "hero",
      label: "Bandeau d'accueil",
      groups: [
        {
          title: "Titre, sous-titre et photo",
          description: "Affichés en haut de la page d'accueil (le titre est suivi de « SEN AURA TECH »).",
          fields: [
            { kind: "text", path: "homeShowcase.hero.mainTitleLine1", label: "Début du titre", wide: true, hint: "Vide : le titre par défaut est utilisé." },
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
          description: "Affichés sous le titre de l'accueil. N'indiquez que des chiffres vérifiables ; laissez vide pour masquer un chiffre.",
          fields: [...stat("projects", 1), ...stat("pros", 2), ...stat("students", 3), ...stat("satisfaction", 4)],
        },
      ],
    },
    {
      id: "testimonials",
      label: "Témoignages",
      groups: [
        {
          title: "Section « avis clients »",
          description: "Affichée sur l'accueil seulement si au moins un témoignage actif existe. N'ajoutez que de vrais avis, avec l'accord du client.",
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
            newItem: (): TestimonialItem => ({ id: `tm-${Date.now()}`, name: "", role: "", quote: "", avatar: "", active: true }),
            summary: (t: TestimonialItem) => ({ title: t.name || "Sans nom", subtitle: t.quote, image: t.avatar || undefined, meta: t.role }),
            fields: [
              { kind: "text", path: "name", label: "Nom du client", required: true },
              { kind: "text", path: "role", label: "Fonction et entreprise", hint: "Ex. Gérante, Boutique Ndar" },
              { kind: "textarea", path: "quote", label: "Témoignage", rows: 4, required: true },
              { kind: "image", path: "avatar", label: "Photo (facultatif)", folder: "sen_aura_tech_showcase" },
            ],
          },
        },
      ],
    },
    {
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
            summary: (p: ShowcaseProItem) => ({ title: p.fullName, subtitle: [p.category, p.region].filter(Boolean).join(" · "), image: p.avatar }),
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
    },
    {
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
            newItem: () => ({ id: `prod-${Date.now()}`, name: "", brand: "", category: "", priceFCFA: 0, stock: 0, image: "" }),
            summary: (p: ShowcaseProductItem) => ({
              title: p.name,
              subtitle: [p.brand, p.category, `${Number(p.priceFCFA || 0).toLocaleString("fr-FR")} FCFA`].filter(Boolean).join(" · "),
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
    },
    {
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
              subtitle: [c.category, `${Number(c.priceFCFA || 0).toLocaleString("fr-FR")} FCFA`].filter(Boolean).join(" · "),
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
    },
  ],
};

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

const WEEKLY_STATUSES: ShowcaseProgramItem["status"][] = ["LIVRÉ & OPÉRATIONNEL", "EN COURS DE SPRINT", "PROCHAIN SPRINT"];

const WEEKLY_COVERS = [
  { label: "Santé / Pharma", url: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=800&auto=format&fit=crop&q=80" },
  { label: "Artisans / Services", url: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=800&auto=format&fit=crop&q=80" },
  { label: "AgriTech & Météo", url: "https://images.unsplash.com/photo-1592982537447-7440770cbfc9?w=800&auto=format&fit=crop&q=80" },
  { label: "Code & Campus", url: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=80" },
];

const nextWeek = (items: ShowcaseProgramItem[]) => (items.length ? Math.max(...items.map((p) => p.weekNumber || 0)) + 1 : 1);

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
      description: "Seules les solutions actives et publiées sont visibles. Si la liste est vide, le site affiche ses exemples par défaut.",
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
          { kind: "image", path: "image", label: "Image de couverture", folder: "sen_aura_tech_weekly", presets: WEEKLY_COVERS, shape: "wide" },
          { kind: "text", path: "title", label: "Nom de l'application", required: true },
          { kind: "text", path: "codename", label: "Nom de code" },
          { kind: "number", path: "weekNumber", label: "Semaine n°", min: 1 },
          { kind: "number", path: "durationDays", label: "Durée du sprint", suffix: "jours", min: 1 },
          { kind: "select", path: "category", label: "Catégorie", options: WEEKLY_CATEGORIES.map((c) => ({ value: c, label: c })) },
          { kind: "select", path: "status", label: "Statut", options: WEEKLY_STATUSES.map((s) => ({ value: s, label: s })) },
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
