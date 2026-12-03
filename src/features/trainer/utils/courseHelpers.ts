import { isVideoUrl } from "@/shared/components/workspace/SpaceKit";
import type { TrainerCourseDTO } from "@/services/api/endpoints/trainer";
/**
 * Lecture d'affichage d'une formation du formateur. Les réponses arrivent déjà à la forme du contrat
 * (mappers/academy.ts : nombres, alias snake_case, instructor / instructorName) ; il ne reste ici que les
 * choix d'affichage (média de couverture, compteur d'inscrits).
 */
type CourseView = Partial<
  Pick<
    TrainerCourseDTO,
    "priceFCFA" | "enrollmentsCount" | "studentsCount" | "videoUrl" | "mainMediaUrl" | "thumbnail" | "coverImage"
  >
>;

export const coursePrice = (c?: CourseView | null) => c?.priceFCFA ?? 0;
/** Espace formateur : nombre réel d'inscriptions (enrollmentsCount, calculé par le serveur) avant le compteur public. */
export const courseStudents = (c?: CourseView | null) => c?.enrollmentsCount ?? c?.studentsCount ?? 0;
export const courseVideo = (c?: CourseView | null): string | undefined =>
  c?.videoUrl || (isVideoUrl(c?.mainMediaUrl) ? c?.mainMediaUrl : undefined) || undefined;
export const courseCover = (c?: CourseView | null): string | undefined => {
  const url = c?.thumbnail || c?.coverImage || c?.mainMediaUrl;
  return url && !isVideoUrl(url) ? url : undefined;
};

/** Formation prête à afficher : couverture sans vidéo, vidéo de présentation, inscrits réels. */
export const normalizeCourse = <C extends TrainerCourseDTO>(c: C) => ({
  ...c,
  studentsCount: courseStudents(c),
  thumbnail: courseCover(c),
  videoUrl: courseVideo(c),
});
