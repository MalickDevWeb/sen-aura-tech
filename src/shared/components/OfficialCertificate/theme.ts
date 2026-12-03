/** Certificat officiel : dimensions, données, couleurs, polices et outils. */
import { Brain, Camera, Code2, GraduationCap, Megaphone, Network, Palette, ShieldCheck, Sun } from "lucide-react";

export const CERTIFICATE_WIDTH = 1123;
export const CERTIFICATE_HEIGHT = 794;

export interface OfficialCertificateData {
  /** Numéro du certificat (SAT-CERT-2026-0042) — imprimé et encodé dans le QR */
  number: string;
  studentName: string;
  courseTitle: string;
  /** Date ISO ou déjà rédigée (« 27 novembre 2026 ») */
  issueDate?: string;
  hoursCount?: number | string;
  /** « Mention Bien », « Très bien »… (vide : « Formation validée ») */
  mention?: string;
  instructorName?: string;
  /** Titre sous la signature (« Formatrice », « Formateur »…) */
  instructorTitle?: string;
  /** Catégorie de la formation (aide à choisir l'icône de la rosette) */
  category?: string;
  /** Mention « APERÇU » en filigrane (certificat non délivré) */
  preview?: boolean;
}

export const NAVY = "#1d1b6b";
export const NAVY_DEEP = "#13114f";
export const SCRIPT = '"Great Vibes", cursive';
export const ENGRAVED = '"Cinzel Variable", "Cinzel", serif';
export const SERIF = '"Playfair Display Variable", "Playfair Display", Georgia, serif';
export const SANS = "var(--font-display)";

/** Lien public de vérification (ouvre la page Academy et vérifie le numéro). */
export const certificateVerifyUrl = (number: string) =>
  `https://www.senauratech.com/academy?certificat=${encodeURIComponent(number)}`;

export function prettyDate(d?: string): string {
  if (!d) return new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  const t = Date.parse(d);
  return /^\d{4}-\d{2}-\d{2}/.test(d) && Number.isFinite(t)
    ? new Date(t).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })
    : d;
}

/** Icône de la rosette selon le domaine de la formation. */
export function domainIcon(text: string) {
  const t = text.toLowerCase();
  if (/(web|react|next|javascript|typescript|python|code|logiciel|développ|programm|mobile|flutter|devops)/.test(t))
    return Code2;
  if (/(solaire|énergie|energie|photovolta)/.test(t)) return Sun;
  if (/(vidéo|video|caméra|camera|surveillance)/.test(t)) return Camera;
  if (/(cyber|sécurité|securite)/.test(t)) return ShieldCheck;
  if (/(réseau|reseau|network|fibre|télécom)/.test(t)) return Network;
  if (/(\bia\b|intelligence|data|donnée)/.test(t)) return Brain;
  if (/(design|graph|ui|ux)/.test(t)) return Palette;
  if (/(marketing|communication|digital|réseaux sociaux)/.test(t)) return Megaphone;
  return GraduationCap;
}
