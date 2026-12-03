/**
 * DashboardLayout — UNE seule mise en page pour tous les espaces connectés
 * (client, prestataire pro, vendeur, formateur, ambassadeur, admin…).
 * Chaque rôle lui passe simplement un menu différent (données), jamais une copie du layout.
 *
 *   ≥ lg : barre latérale marine fixe + barre supérieure + contenu sur fond clair
 *   < lg : la barre latérale devient un Drawer ouvert par le bouton menu
 */
// Point d'entrée : le code est rangé dans ./DashboardLayout/
export type { DashboardMenuItem, DashboardLayoutProps } from "./DashboardLayout/types";
export { DashboardLayout } from "./DashboardLayout/DashboardLayout";
export { default } from "./DashboardLayout/DashboardLayout";
