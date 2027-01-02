/**
 * Forme d'affichage des formations de la page Academy (catalogue GET /api/courses) et pôles de filtrage.
 */
import type { CourseDTO } from "@/services/api/contract/types";

export type CategoryKey = "dev" | "ia" | "reseaux" | "gestion" | "autres";

export const CATEGORIES: { key: CategoryKey; label: string }[] = [
  { key: "dev", label: "Développement" },
  { key: "ia", label: "IA & Data" },
  { key: "reseaux", label: "Réseaux & Sécurité" },
  { key: "gestion", label: "Gestion de projet" },
  { key: "autres", label: "Autres" },
];

export interface AcademyCourse {
  id: string;
  title: string;
  category: string;
  categoryKey: CategoryKey;
  instructor: string;
  instructorRole?: string;
  instructorAvatar?: string;
  duration?: string;
  level?: string;
  priceFCFA: number;
  rating: number;
  reviewsCount?: number;
  studentsCount: number;
  thumbnail?: string;
  whatsappGroupUrl?: string;
  attachmentImages: string[];
  description?: string;
  curriculum: string[];
  certificate: boolean;
  reviews: { author: string; rating: number; comment: string }[];
}

export function categoryKeyOf(category: string): CategoryKey {
  const c = (category || "").toLowerCase();
  if (/\bia\b|intelligence|data|\bai\b|machine|gemini/.test(c)) return "ia";
  if (/réseau|reseau|sécurité|securite|cyber|infra|télécom|telecom/.test(c)) return "reseaux";
  if (/gestion|projet|entrepreneur|management|métier|metier|business/.test(c)) return "gestion";
  if (/dev|web|mobile|informatique|logiciel|code|cloud|program/.test(c)) return "dev";
  return "autres";
}

/**
 * Formation du catalogue (déjà à la forme du contrat : mappers/academy.ts → toCourse lit aussi instructor,
 * studentsCount, price, image, programme en objets…) → forme d'affichage de la page Academy.
 * Les avis ne figurent pas dans le catalogue : la fiche affiche « aucun avis » tant qu'aucune source ne les fournit.
 */
export function normalizeCourse(c: CourseDTO): AcademyCourse | null {
  if (!c.id) return null;
  return {
    id: c.id,
    title: c.title,
    category: c.category,
    categoryKey: categoryKeyOf(c.category),
    instructor: c.instructorName,
    instructorRole: c.instructorRole || undefined,
    instructorAvatar: /^https?:|^\//.test(c.instructorAvatar) ? c.instructorAvatar : undefined,
    duration: c.duration || (c.durationHours ? `${c.durationHours} h` : undefined),
    level: c.level,
    priceFCFA: c.priceFCFA,
    rating: c.rating,
    reviewsCount: undefined,
    studentsCount: c.studentsEnrolled,
    thumbnail: c.thumbnail || undefined,
    whatsappGroupUrl: c.whatsappGroupUrl,
    attachmentImages: c.attachmentImages ?? [],
    description: c.description || undefined,
    curriculum: c.curriculum ?? [],
    certificate: c.certificateProvided,
    reviews: [],
  };
}

/** Filtre « Tarif » du catalogue : "" = toutes, "free" = gratuites (0 FCFA), "paid" = payantes. */
export type PriceFilter = "" | "free" | "paid";
export const matchesPrice = (c: AcademyCourse, p: PriceFilter) =>
  !p || (p === "free" ? c.priceFCFA <= 0 : c.priceFCFA > 0);
