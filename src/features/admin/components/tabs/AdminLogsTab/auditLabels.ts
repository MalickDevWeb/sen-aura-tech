/** Journal d'audit : ton du badge, catégorie lisible et détail traduit d'une action (le code brut n'est jamais affiché). */
import type { BadgeTone } from "@/shared/ui";
import { ROLE_LABELS } from "../../../types";

export const auditTone = (action: string): BadgeTone =>
  action.startsWith("VIEW_AS") || action.startsWith("TEAM_")
    ? "gold"
    : /DELETED|SUSPEND|UNVERIFIED/.test(action)
      ? "danger"
      : action.startsWith("PIN") || action.startsWith("SECURITY") || action === "IP_UNBLOCKED"
        ? "warning"
        : "navy";

/** Catégorie lisible d'une action d'audit (le code brut n'est jamais affiché). */
export const AUDIT_CATEGORIES: [RegExp, string][] = [
  [/^VIEW_AS/, "Voir comme"],
  [/^TEAM_/, "Équipe"],
  [/^(USER|PROFILE|PIN)/, "Compte"],
  [/^(SECURITY|IP_)/, "Sécurité"],
  [/^ambassador\./, "Ambassadeur"],
  [/^PARTNER/, "Partenaire"],
  [/^(QUOTE|TICKET)/, "Devis & support"],
  [/^(ORDER|INVOICE|PRODUCT|VENDOR)/, "Boutique"],
  [/^(COURSE|ENROLLMENT|CERTIFICATE|TRAINER)/, "Academy"],
  [/^(PRO_|PROVIDER|BOOKING)/, "Prestataire"],
  [/^CONFIG/, "Configuration"],
];
/** Codes techniques fréquents dans le détail d'une action (rôles, statuts) → libellés français. */
export const DETAIL_CODES: Record<string, string> = {
  ...ROLE_LABELS,
  EN_ATTENTE: "en attente",
  SUCCES: "payé",
  ECHEC: "échoué",
  EN_PREPARATION: "en préparation",
  EXPEDIEE: "expédiée",
  LIVREE: "livrée",
  ANNULEE: "annulée",
  ACTIVE: "actif",
  PENDING: "en attente",
  SUSPENDED: "suspendu",
  OUVERT: "ouvert",
  EN_COURS: "en cours",
  RESOLU: "résolu",
  VALIDE: "validé",
  REFUSE: "refusé",
  PAYE: "payé",
  REJETE: "rejeté",
  CONFIRMEE: "confirmée",
  ACCEPTEE: "acceptée",
  EN_ROUTE: "en route",
  SUR_SITE: "sur site",
  TRAVAUX_EN_COURS: "travaux en cours",
  TERMINEE: "terminée",
  DISPONIBLE: "disponible",
  EN_ETUDE: "en étude",
  PROPOSITION_ENVOYEE: "proposition envoyée",
  GRATUIT: "gratuit",
  BROUILLON: "brouillon",
  PUBLIE: "publié",
  ARCHIVE: "archivé",
  SUSPENDUE: "suspendue",
  RETIREE: "retirée",
  EXPIREE: "expirée",
};
/** Champs modifiés (liste technique « title,category,… ») → libellés lisibles. */
export const FIELD_LABELS: Record<string, string> = {
  title: "titre",
  category: "catégorie",
  level: "niveau",
  description: "description",
  duration: "durée",
  durationHours: "durée",
  priceFCFA: "prix",
  mediaType: "type de média",
  mainMediaUrl: "média principal",
  attachmentImages: "images",
  curriculum: "programme",
  status: "statut",
  name: "nom",
  fullName: "nom",
  phone: "téléphone",
  email: "e-mail",
  region: "ville",
  bio: "présentation",
  skills: "compétences",
  stock: "stock",
  images: "images",
  role: "rôle",
};
export const humanizeFields = (text: string) =>
  /^[a-zA-Z]+(\s*,\s*[a-zA-Z]+)+$/.test(text.trim())
    ? `Champs modifiés : ${[...new Set(text.split(",").map((f) => FIELD_LABELS[f.trim()] ?? f.trim()))].join(", ")}`
    : text;
export const humanizeDetail = (text?: string) =>
  humanizeFields(text || "")
    .replace(/\b[A-Z][A-Z_]{2,}\b/g, (code) => DETAIL_CODES[code] ?? code)
    .replace(/\b(\d{4,}) FCFA\b/g, (_, n: string) => `${Number(n).toLocaleString("fr-FR")} FCFA`);

export const auditCategory = (action: string) => AUDIT_CATEGORIES.find(([re]) => re.test(action))?.[1] ?? "Autre";
