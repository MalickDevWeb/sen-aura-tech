/**
 * Formats d'affichage communs à toute l'application (dates, libellés métier).
 * Une seule implémentation : ne pas redéfinir ces helpers dans un module.
 * (Les montants passent par `PriceDisplay` / `formatCurrency` de src/config/constants.)
 */

type DateInput = string | number | Date | null | undefined;

export interface FormatDateOptions {
  /** Ajoute l'heure (« 12 août 2026 à 14:30 ») */
  withTime?: boolean;
  /** Mois abrégé (défaut, « 12 août 2026 ») ou complet (« 12 août 2026 » / « 3 septembre 2026 ») */
  month?: "short" | "long";
}

const toDate = (value: DateInput): Date | null => {
  if (value === null || value === undefined || value === "") return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

/**
 * Date en français (« 12 nov. 2026 »). Chaîne vide si absente ; une chaîne non reconnue
 * comme date est renvoyée telle quelle (ex. « Demain matin »). Usage : `formatDate(x) || "—"`.
 */
export function formatDate(value?: DateInput, { withTime = false, month = "short" }: FormatDateOptions = {}): string {
  const d = toDate(value);
  if (!d) return typeof value === "string" ? value : "";
  return d.toLocaleDateString("fr-FR", {
    day: "numeric",
    month,
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

/** Date relative en français (« il y a 2 jours », « dans 3 heures ») ; au-delà de 30 jours, date courte. */
export function timeAgo(value?: DateInput): string {
  const date = toDate(value);
  if (!date) return "";
  // Anciens Safari (iOS 12-13) : pas d'Intl.RelativeTimeFormat → date courte plutôt qu'un écran en erreur
  if (typeof Intl.RelativeTimeFormat !== "function") return formatDate(date);
  const diff = date.getTime() - Date.now();
  const rtf = new Intl.RelativeTimeFormat("fr", { numeric: "auto" });
  const minutes = Math.round(diff / 60000);
  if (Math.abs(minutes) < 60) return rtf.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return rtf.format(hours, "hour");
  const days = Math.round(hours / 24);
  if (Math.abs(days) < 30) return rtf.format(days, "day");
  return formatDate(date);
}

/** Libellés FR des pôles d'activité (clé PoleType). */
export const POLE_LABELS: Record<string, string> = {
  SOLUTIONS_NUMERIQUES: "Solutions numériques",
  INFRASTRUCTURES_TECHNIQUES: "Infrastructures tech",
  CONSEIL: "Conseil & ingénierie",
  ACADEMY: "Academy",
  MARKETPLACE: "Marketplace des pros",
  BOUTIQUE: "Boutique",
};

/** Libellé lisible d'un pôle (clé PoleType ou texte libre). */
export const poleLabel = (pole?: string | null) => (pole ? (POLE_LABELS[pole] ?? pole) : "");

/** Libellés des moyens de paiement / versement. */
const PAYMENT_LABELS: Record<string, string> = {
  WAVE: "Wave",
  ORANGE_MONEY: "Orange Money",
  FREE_MONEY: "Free Money",
  CARD: "Carte bancaire",
  VIREMENT: "Virement",
  VIREMENT_BANCAIRE: "Virement",
};

/** Libellé lisible d'un moyen de paiement (« ORANGE_MONEY » → « Orange Money »). */
export const paymentLabel = (method?: string | null) =>
  method ? (PAYMENT_LABELS[method.toUpperCase()] ?? method) : "";
