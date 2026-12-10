/** API publique du feature « Academy ». */
export { AcademyPage as AcademyView } from "./pages/AcademyPage";
export { CourseThumb } from "./components/CourseCard";
export { normalizeCourse } from "./components/courseUtils";
export { useAcademyCourses } from "./hooks/useAcademyCourses";
// Onglet « Mes formations » réutilisé par l'espace client.
export * from "./components/tabs/StudentDashTab";
export { useMyEnrollments } from "./hooks/useMyEnrollments";
