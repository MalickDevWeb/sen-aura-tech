/** API publique du feature « Academy ». */
export { AcademyPage as AcademyView } from "./pages/AcademyPage";
// Onglet « Mes formations » réutilisé par l'espace client.
export * from "./components/tabs/StudentDashTab";
export { useMyEnrollments } from "./hooks/useMyEnrollments";
