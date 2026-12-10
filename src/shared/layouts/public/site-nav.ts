/** Navigation publique du site (en-tête, menu mobile, pied de page). */
import { isTabOpen, useSystemConfig } from "@/config/system-config";
import type { LucideIcon } from "lucide-react";
import { GraduationCap, Handshake, Heart, Info, Laptop, LayoutGrid, Megaphone, Rocket, Settings, ShieldCheck, ShoppingCart, UserPlus, Users } from "lucide-react";
import { DEFAULT_BUSINESS_WHATSAPP, whatsappLink } from "@/services/notifications/contact";

export interface NavLink {
  tab: string;
  label: string;
  hint?: string;
  /** Icône officielle de la rubrique : la même partout (accueil, menus, pages) */
  icon?: LucideIcon;
}

/**
 * Icônes officielles des rubriques — UNE source pour tout le site (style contour lucide, cohérent avec les pages).
 * Pour changer l'icône d'un pôle, on la change ici et elle change partout.
 */
export const SECTION_ICONS: Record<string, LucideIcon> = {
  services: LayoutGrid,
  solutions_numeriques: Laptop,
  infrastructures_techniques: ShieldCheck,
  conseil: Settings,
  academy: GraduationCap,
  marketplace: Users,
  boutique: ShoppingCart,
  a_propos: Info,
  ecosystem: Handshake,
  ambassadeur: Megaphone,
  rejoindre: UserPlus,
  une_semaine_une_solution: Rocket,
  projects: Rocket,
  donations: Heart,
};

/**
 * Visuels animés des 6 pôles (WebP animés de la marque) — UNE source pour les cartes de l'accueil et de « Nos Services ».
 * Servis tels quels (pas de retraitement Next/Image, qui figerait l'animation).
 */
export const SERVICE_VISUALS: Record<string, string> = {
  solutions_numeriques: "/images/cards/solutions-numeriques.webp",
  infrastructures_techniques: "/images/cards/infrastructures-techniques.webp",
  conseil: "/images/cards/conseil-ingenierie.webp",
  academy: "/images/cards/academy.webp",
  marketplace: "/images/cards/marketplace.webp",
  boutique: "/images/cards/boutique.webp",
};

export interface NavEntry {
  label: string;
  /** Lien direct… */
  tab?: string;
  /** …ou menu déroulant */
  children?: NavLink[];
  /** Lien mis en avant (pastille or + icône) : Academy, Marketplace, Boutique */
  featured?: boolean;
  /** Lien du panier (Boutique) : affiche le nombre d'articles et, sur sa page, ouvre le panier */
  cart?: boolean;
  /** Affiché seulement à partir de cette largeur d'écran (l'en-tête bureau n'a pas la place en dessous) */
  showFrom?: "xl" | "2xl";
  icon?: LucideIcon;
}

/** Les 6 pôles (menu « Nos Services », page Nos Services, cartes de l'accueil). */
export const SERVICE_LINKS: NavLink[] = [
  { tab: "solutions_numeriques", label: "Solutions Numériques", hint: "Web, mobile, ERP, CRM, IA, cloud", icon: SECTION_ICONS.solutions_numeriques },
  { tab: "infrastructures_techniques", label: "Infrastructures Tech", hint: "Vidéosurveillance, réseaux, solaire", icon: SECTION_ICONS.infrastructures_techniques },
  { tab: "conseil", label: "Conseil & Ingénierie", hint: "Audit, transformation, gestion de projet", icon: SECTION_ICONS.conseil },
  { tab: "academy", label: "Academy", hint: "Formations, bootcamps, certifications", icon: SECTION_ICONS.academy },
  { tab: "marketplace", label: "Marketplace des Pros", hint: "Professionnels vérifiés près de chez vous", icon: SECTION_ICONS.marketplace },
  { tab: "boutique", label: "Boutique", hint: "Matériel tech, paiement Wave / OM", icon: SECTION_ICONS.boutique },
];

/** Page « Nos Services » (vue d'ensemble des 6 pôles) : menu « Nos Services » et panneau « Menu » mobile. */
export const SERVICES_OVERVIEW_LINK: NavLink = { tab: "services", label: "Tous nos services", hint: "Vue d'ensemble des 6 pôles", icon: SECTION_ICONS.services };

export const ABOUT_LINKS: NavLink[] = [
  { tab: "a_propos", label: "Qui sommes-nous", hint: "Mission, vision, valeurs", icon: SECTION_ICONS.a_propos },
  { tab: "projects", label: "Nos projets", hint: "Solutions et réalisations de SEN AURA TECH", icon: SECTION_ICONS.projects },
  { tab: "donations", label: "Soutenir nos projets", hint: "Contribuer à la collecte de dons", icon: SECTION_ICONS.donations },
  { tab: "ecosystem", label: "Partenaires & Écosystème", hint: "Notre réseau, devenir partenaire", icon: SECTION_ICONS.ecosystem },
  { tab: "ambassadeur", label: "Programme Ambassadeurs", hint: "Recommandez, gagnez des commissions", icon: SECTION_ICONS.ambassadeur },
  { tab: "rejoindre", label: "Rejoindre l'équipe", hint: "Emplois, stages, bénévolat, candidature", icon: SECTION_ICONS.rejoindre },
  { tab: "une_semaine_une_solution", label: "1 Semaine = 1 Application", hint: "Nos solutions livrées chaque semaine", icon: SECTION_ICONS.une_semaine_une_solution },
];

export const MAIN_NAV: NavEntry[] = [
  // Sous 1536 px, « Accueil » se masque : le logo mène déjà à l'accueil.
  { label: "Accueil", tab: "home", showFrom: "2xl" },
  { label: "À propos", children: ABOUT_LINKS },
  { label: "Nos Services", children: [SERVICES_OVERVIEW_LINK, ...SERVICE_LINKS] },
  // Pas de « Contact » ici : le bouton doré « Nous Contacter » de l'en-tête y mène déjà (pas de doublon).
  // Sous 1280 px, les pastilles Academy et Marketplace se masquent : elles restent dans le menu « Nos Services ».
  { label: "Academy", tab: "academy", featured: true, showFrom: "xl", icon: SECTION_ICONS.academy },
  { label: "Marketplace", tab: "marketplace", featured: true, showFrom: "xl", icon: SECTION_ICONS.marketplace },
  { label: "Boutique", tab: "boutique", featured: true, cart: true, icon: SECTION_ICONS.boutique },
];

export const FOOTER_LINKS: NavLink[] = [
  { tab: "home", label: "Accueil" },
  { tab: "a_propos", label: "À propos" },
  { tab: "services", label: "Nos Services" },
  { tab: "rejoindre", label: "Nous rejoindre" },
  { tab: "projects", label: "Projets" },
  { tab: "donations", label: "Dons" },
  { tab: "contact", label: "Contact" },
];

export const CONTACT_INFO = {
  phoneDisplay: "+221 70 533 46 11",
  phoneHref: "tel:+221705334611",
  email: "senauratech@gmail.com",
  address: "Dakar, Sénégal",
  hours: "Lun – Sam : 8h – 20h",
};

export const SOCIAL_LINKS = {
  facebook: "https://www.facebook.com/senauratech/",
  youtube: "https://www.youtube.com/channel/UCHgfiEEEzZ5-0BPgK1QvUOg",
  linkedin: "https://www.linkedin.com/in/senauratech",
  tiktok: "https://www.tiktok.com/@senauratech5",
  email: `mailto:${CONTACT_INFO.email}`,
  whatsapp: whatsappLink(DEFAULT_BUSINESS_WHATSAPP),
};

export const isEntryActive = (entry: NavEntry, activeTab: string) =>
  entry.tab === activeTab || !!entry.children?.some((c) => c.tab === activeTab);

/** Recherche globale : oriente vers la bonne page selon les mots-clés. */
export function routeSearch(query: string): string {
  const q = query.toLowerCase();
  const has = (...words: string[]) => words.some((w) => q.includes(w));
  if (has("plombier", "électricien", "electricien", "maçon", "macon", "peintre", "artisan", "réparateur", "pro ")) return "marketplace";
  if (has("formation", "cours", "apprendre", "bootcamp", "certif")) return "academy";
  if (has("ordinateur", "pc", "acheter", "prix", "caméra", "camera", "routeur", "panneau", "produit")) return "boutique";
  if (has("vidéosurveillance", "videosurveillance", "fibre", "réseau", "reseau", "solaire", "alarme")) return "infrastructures_techniques";
  if (has("audit", "conseil", "projet", "cahier des charges", "transformation")) return "conseil";
  return "solutions_numeriques";
}

/* ---------------- Services ouverts (Paramètres → Pilotage du site) ---------------- */

/** Menu principal sans les services fermés par l'administration. */
export function useOpenNav(): NavEntry[] {
  const config = useSystemConfig();
  return MAIN_NAV.map((e) => (e.children ? { ...e, children: e.children.filter((c) => isTabOpen(config, c.tab)) } : e)).filter(
    (e) => (e.children ? e.children.length > 0 : !e.tab || isTabOpen(config, e.tab))
  );
}

/** Les pôles et services ouverts (accueil, formulaire de contact). */
export function useOpenServiceLinks(): NavLink[] {
  const config = useSystemConfig();
  return SERVICE_LINKS.filter((l) => isTabOpen(config, l.tab));
}

/** Pages « À propos » ouvertes (menu ☰ mobile : ce que la barre du bas ne propose pas). */
export function useOpenAboutLinks(): NavLink[] {
  const config = useSystemConfig();
  return ABOUT_LINKS.filter((l) => isTabOpen(config, l.tab));
}
