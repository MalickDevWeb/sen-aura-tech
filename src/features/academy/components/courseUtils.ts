/**
 * Normalisation des formations renvoyées par /api/courses (schéma Neon : instructor, duration,
 * studentsCount, curriculum…) et de l'ancien CourseDTO (instructorName, durationHours…).
 */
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

const num = (v: unknown, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

export function normalizeCourse(raw: any): AcademyCourse | null {
  if (!raw || !raw.id) return null;
  const category = String(raw.category || "Autres");
  const curriculum: string[] = Array.isArray(raw.curriculum)
    ? raw.curriculum
        .map((m: any) => (typeof m === "string" ? m : m?.title || m?.name || ""))
        .filter((s: string) => !!s && s.trim().length > 0)
    : [];
  const reviews = Array.isArray(raw.reviews)
    ? raw.reviews
        .map((r: any) => ({
          author: String(r?.author || r?.studentName || "Apprenant"),
          rating: num(r?.rating, 5),
          comment: String(r?.comment || r?.text || ""),
        }))
        .filter((r: { comment: string }) => r.comment)
    : [];
  const reviewsCount = raw.reviewsCount ?? raw.reviews_count ?? (reviews.length ? reviews.length : undefined);
  return {
    id: String(raw.id),
    title: String(raw.title || "Formation SEN AURA Academy"),
    category,
    categoryKey: categoryKeyOf(category),
    instructor: String(raw.instructor || raw.instructorName || "Formateur SEN AURA"),
    instructorRole: raw.instructorRole || undefined,
    instructorAvatar:
      raw.instructorAvatar && /^https?:|^\//.test(raw.instructorAvatar) ? raw.instructorAvatar : undefined,
    duration: raw.duration || (raw.durationHours ? `${raw.durationHours} h` : undefined),
    level: raw.level || undefined,
    priceFCFA: num(raw.priceFCFA ?? raw.price, 0),
    rating: num(raw.rating, 0),
    reviewsCount: reviewsCount !== undefined ? num(reviewsCount) : undefined,
    studentsCount: num(raw.studentsCount ?? raw.studentsEnrolled, 0),
    thumbnail: raw.thumbnail || raw.image || undefined,
    description: raw.description || undefined,
    curriculum,
    certificate: raw.certificateProvided !== false,
    reviews,
  };
}
