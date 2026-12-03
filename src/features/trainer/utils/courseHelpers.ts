import { isVideoUrl } from "@/shared/components/workspace/SpaceKit";
/**
 * Lecture uniforme d'une formation, quelle que soit sa provenance
 * (catalogue /api/courses en camelCase, ligne brute renvoyée par POST /api/trainer/courses en snake_case,
 * ou anciens objets locaux).
 */

export const coursePrice = (c: any) => Number(c?.priceFCFA ?? c?.price_fcfa ?? c?.price ?? 0) || 0;
/** Espace formateur : nombre réel d'inscriptions (enrollmentsCount, calculé par le serveur) avant le compteur public. */
export const courseStudents = (c: any) =>
  Number(c?.enrollmentsCount ?? c?.studentsCount ?? c?.students_count ?? c?.enrolled ?? 0) || 0;
export const courseVideo = (c: any): string | undefined =>
  c?.videoUrl || c?.video_url || (isVideoUrl(c?.mainMediaUrl) ? c.mainMediaUrl : undefined) || undefined;
export const courseCover = (c: any): string | undefined => {
  const url = c?.thumbnail || c?.coverImage || c?.mainMediaUrl;
  return url && !isVideoUrl(url) ? url : undefined;
};

/** Ramène une formation sur les champs camelCase utilisés par l'interface. */
export const normalizeCourse = (c: any) => ({
  ...c,
  title: c?.title || c?.name || "Formation",
  priceFCFA: coursePrice(c),
  studentsCount: courseStudents(c),
  thumbnail: courseCover(c),
  videoUrl: courseVideo(c),
  instructor: c?.instructor || c?.instructorName,
});
