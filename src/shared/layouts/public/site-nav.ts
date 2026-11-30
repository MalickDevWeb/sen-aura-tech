/** Navigation publique du site (en-tête, menu mobile, pied de page). */

export interface NavLink {
  tab: string;
  label: string;
  hint?: string;
}

export interface NavEntry {
  label: string;
  /** Lien direct… */
  tab?: string;
  /** …ou menu déroulant */
  children?: NavLink[];
}

/** Les 6 pôles (menu « Nos Services », page Nos Services, cartes de l'accueil). */
export const SERVICE_LINKS: NavLink[] = [
  { tab: "solutions_numeriques", label: "Solutions Numériques", hint: "Web, mobile, ERP, CRM, IA, cloud" },
  { tab: "infrastructures_techniques", label: "Infrastructures Tech", hint: "Vidéosurveillance, réseaux, solaire" },
  { tab: "conseil", label: "Conseil & Ingénierie", hint: "Audit, transformation, gestion de projet" },
  { tab: "academy", label: "Academy", hint: "Formations, bootcamps, certifications" },
  { tab: "marketplace", label: "Marketplace des Pros", hint: "Professionnels vérifiés près de chez vous" },
  { tab: "boutique", label: "Boutique", hint: "Matériel tech, paiement Wave / OM" },
];

export const ABOUT_LINKS: NavLink[] = [
  { tab: "a_propos", label: "Qui sommes-nous", hint: "Mission, vision, valeurs" },
  { tab: "ecosystem", label: "Partenaires & Écosystème", hint: "Notre réseau, devenir partenaire" },
  { tab: "ambassadeur", label: "Programme Ambassadeurs", hint: "Recommandez, gagnez des commissions" },
  { tab: "une_semaine_une_solution", label: "1 Semaine = 1 Application", hint: "Nos solutions livrées chaque semaine" },
];

export const MAIN_NAV: NavEntry[] = [
  { label: "Accueil", tab: "home" },
  { label: "À propos", children: ABOUT_LINKS },
  { label: "Nos Services", children: [{ tab: "services", label: "Tous nos services", hint: "Vue d'ensemble des 6 pôles" }, ...SERVICE_LINKS] },
  { label: "Contact", tab: "contact" },
];

export const FOOTER_LINKS: NavLink[] = [
  { tab: "home", label: "Accueil" },
  { tab: "a_propos", label: "À propos" },
  { tab: "services", label: "Nos Services" },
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
  whatsapp: "https://wa.me/221705334611",
};

export const whatsappLink = (text: string) => `${SOCIAL_LINKS.whatsapp}?text=${encodeURIComponent(text)}`;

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
