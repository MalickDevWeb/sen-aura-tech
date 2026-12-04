/**
 * Visuels du site remplaçables depuis l'administration (photo, image animée GIF / WebP) : un emplacement par visuel.
 * Remplacer ou retirer un visuel ne le perd jamais : l'ancien part dans les brouillons de la personne qui agit, d'où
 * il peut être remis en place. Seul un ADMIN supprime définitivement un brouillon, en confirmant avec son code PIN.
 * Source unique des emplacements pour le contrat, le faux serveur, l'administration et les pages publiques.
 */

export interface SiteVisualSlotDef {
  key: string;
  /** Nom affiché dans l'administration */
  label: string;
  /** Page où il apparaît (libellé) */
  page: string;
  /** Format attendu : carte 16:9 ou bannière 3:1 */
  ratio: "16:9" | "3:1";
  /** Visuel livré avec le site (utilisé tant qu'aucun remplacement n'est publié) */
  defaultSrc: string;
}

const card = (tab: string, label: string, file: string): SiteVisualSlotDef => ({
  key: `services.carte.${tab}`,
  label: `Carte « ${label} »`,
  page: "Accueil et Nos Services",
  ratio: "16:9",
  defaultSrc: `/images/cards/${file}.webp`,
});

const banner = (key: string, label: string, file: string): SiteVisualSlotDef => ({
  key: `banniere.${key}`,
  label: `Bannière « ${label} »`,
  page: label,
  ratio: "3:1",
  defaultSrc: `/images/banners/${file}-large.webp`,
});

export const SITE_VISUAL_SLOTS: readonly SiteVisualSlotDef[] = [
  card("solutions_numeriques", "Solutions Numériques", "solutions-numeriques"),
  card("infrastructures_techniques", "Infrastructures Tech", "infrastructures-techniques"),
  card("conseil", "Conseil & Ingénierie", "conseil-ingenierie"),
  card("academy", "Academy", "academy"),
  card("marketplace", "Marketplace des Pros", "marketplace"),
  card("boutique", "Boutique", "boutique"),
  banner("services", "Nos Services", "services"),
  banner("solutions_numeriques", "Solutions Numériques", "solutions-numeriques"),
  banner("infrastructures_techniques", "Infrastructures Tech", "infrastructures-techniques"),
  banner("conseil", "Conseil & Ingénierie", "conseil-ingenierie"),
  banner("academy", "Academy", "academy"),
  banner("marketplace", "Marketplace des Pros", "marketplace-pros"),
  banner("boutique", "Boutique", "boutique"),
  banner("partenaires", "Partenaires & Écosystème", "partenaires"),
  {
    key: "rejoindre.hero",
    label: "Photo du bandeau « Rejoindre »",
    page: "Rejoindre",
    ratio: "16:9",
    defaultSrc: "/images/pages/rejoindre-equipe.webp",
  },
  {
    key: "conseil.accompagnement",
    label: "Photo « Accompagnement »",
    page: "Conseil & Ingénierie",
    ratio: "16:9",
    defaultSrc: "/images/pages/conseil-accompagnement.webp",
  },
];

export const SITE_VISUAL_KEYS: ReadonlySet<string> = new Set(SITE_VISUAL_SLOTS.map((s) => s.key));
export const siteVisualSlot = (key: string) => SITE_VISUAL_SLOTS.find((s) => s.key === key);

/** Pourquoi un visuel est parti dans les brouillons. */
export const VISUAL_DRAFT_REASONS = ["REMPLACE", "RETIRE"] as const;
export type VisualDraftReason = (typeof VISUAL_DRAFT_REASONS)[number];
export const VISUAL_DRAFT_REASON_LABELS: Record<VisualDraftReason, string> = {
  REMPLACE: "Remplacé",
  RETIRE: "Retiré",
};

/** Formats acceptés : photos et images animées (GIF, WebP animé). */
export const SITE_VISUAL_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
/** Dossier Cloudinary des visuels du site. */
export const SITE_VISUAL_FOLDER = "sen_aura_tech_showcase";

/** Messages communs (contrat, faux serveur, écrans). */
export const SITE_VISUAL_MSG = {
  slotUnknown: "Emplacement de visuel inconnu.",
  urlInvalid: "Adresse du visuel invalide (https:// attendu).",
  draftNotFound: "Brouillon introuvable.",
  notReplaced: "Aucun visuel remplacé à cet emplacement.",
  pinRequired: "Saisissez votre code PIN pour confirmer la suppression définitive.",
  pinWrong: "Code PIN incorrect : suppression annulée.",
  pinLocked: "Trop d'essais : réessayez dans 15 minutes.",
  adminOnly: "Seul un administrateur peut supprimer définitivement un visuel.",
} as const;
