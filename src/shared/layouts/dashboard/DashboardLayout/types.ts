/** Espaces connectés : entrées de menu et propriétés du gabarit. */
import React from "react";
import { type ActivityItem } from "@/shared/ui";

export interface DashboardMenuItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: React.ReactNode;
  /** Autres identifiants d'onglet qui activent aussi cette entrée (ex. « shop » pour « store ») */
  match?: string[];
  /** Sous-groupe du menu (titre affiché au-dessus des entrées consécutives de même section) */
  section?: string;
}

export interface DashboardLayoutProps {
  user: { name: string; avatarUrl?: string | null; roleLabel: string };
  /** Libellé de l'espace (ex. « Espace Client ») — sous-titre de la barre supérieure */
  spaceLabel?: string;
  menu: DashboardMenuItem[];
  /** Raccourcis secondaires (activer un profil, quitter l'espace…) affichés sous un filet */
  secondaryMenu?: DashboardMenuItem[];
  /** Mobile et tablette : onglets de la barre inférieure (id d'une entrée de `menu` + libellé court) ; « Plus » ouvre le menu */
  mobileTabs?: { id: string; label: string }[];
  activeId: string;
  onSelect: (id: string) => void;
  /** Titre de page ; par défaut le libellé de l'entrée active */
  title?: React.ReactNode;
  onLogout: () => void;
  onNavigateToPublic: () => void;
  /** Actions supplémentaires dans la barre supérieure (masquées sur mobile) */
  topbarActions?: React.ReactNode;
  /** Contenu ajouté en tête du menu mobile (ex. sélecteur de profil) */
  drawerExtra?: React.ReactNode;
  notifications?: ActivityItem[];
  /** Ouverture du menu mobile contrôlée de l'extérieur (optionnel) */
  mobileOpen?: boolean;
  onMobileOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
}
