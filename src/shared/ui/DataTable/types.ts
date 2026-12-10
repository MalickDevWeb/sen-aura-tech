import type React from "react";

export interface DataTableColumn<T> {
  key: string;
  header: React.ReactNode;
  render: (row: T) => React.ReactNode;
  align?: "left" | "right" | "center";
  /** Classes supplémentaires des cellules (bureau), ex. "whitespace-nowrap" */
  className?: string;
  /** Colonne-titre de la carte mobile (une seule ; défaut : la première) */
  primary?: boolean;
  /** Affichée à droite du titre de la carte mobile (ex. statut) */
  aside?: boolean;
  /** Masquée dans la carte mobile */
  hideOnMobile?: boolean;
}

/** Action déclarative : bouton icône sur bureau, bouton libellé sur mobile. */
export interface DataTableAction<T> {
  label: string | ((row: T) => string);
  icon?: React.ReactNode;
  onClick: (row: T) => void;
  /** "primary" = action principale, toujours avec son libellé ; "danger" = suppression */
  tone?: "default" | "primary" | "danger";
  hidden?: (row: T) => boolean;
  disabled?: (row: T) => boolean;
  /** Lien externe (WhatsApp…) : rendu en <a target="_blank"> */
  href?: (row: T) => string;
}

export interface DataTableFilter<T> {
  id: string;
  label: string;
  /** Sans `match`, le filtre laisse tout passer (ex. « Tous ») */
  match?: (row: T) => boolean;
}

export interface DataTableBulkAction<T> {
  label: string;
  icon?: React.ReactNode;
  tone?: "default" | "primary" | "danger";
  onClick: (selectedRows: T[], clearSelection: () => void) => void | Promise<void>;
  disabled?: (selectedRows: T[]) => boolean;
}

export interface DataTableEmpty {
  icon?: React.ReactNode;
  title: React.ReactNode;
  text?: React.ReactNode;
  action?: React.ReactNode;
}

export interface DataTableProps<T> {
  rows: T[];
  rowKey: (row: T) => string;
  columns: DataTableColumn<T>[];
  /** Nom accessible du tableau (lu par les lecteurs d'écran) */
  label: string;
  /** Actions de ligne : liste déclarative, ou rendu libre (boutons) */
  actions?: DataTableAction<T>[] | ((row: T) => React.ReactNode);
  /** En-tête de la colonne d'actions (bureau) */
  actionsHeader?: string;
  /** Texte indexé par la recherche ; sans cette prop, pas de champ de recherche */
  searchText?: (row: T) => string;
  searchPlaceholder?: string;
  /** Recherche contrôlée (optionnelle) */
  search?: string;
  onSearchChange?: (v: string) => void;
  /** Pastilles de filtre (le premier est le filtre par défaut), avec compteurs */
  filters?: DataTableFilter<T>[];
  /** Filtre contrôlé (optionnel) */
  filter?: string;
  onFilterChange?: (id: string) => void;
  /** Boutons à droite de la barre d'outils */
  toolbar?: React.ReactNode;
  /** Actions groupées (active les cases à cocher et « Tout sélectionner ») */
  bulkActions?: DataTableBulkAction<T>[];
  /** Indique si une ligne peut être sélectionnée (défaut : toutes) */
  canSelect?: (row: T) => boolean;
  /** Nombre de lignes par page ; sans valeur, pas de pagination */
  pageSize?: number;
  loading?: boolean;
  /** État vide : configuration d'EmptyState ou nœud libre */
  empty?: DataTableEmpty | React.ReactNode;
  /** Ligne mise en avant (fond or clair) */
  highlight?: (row: T) => boolean;
  /**
   * "card" (défaut) : le tableau est une carte autonome.
   * "inset" : tableau posé dans une carte existante (bordure sans ombre).
   */
  frame?: "card" | "inset";
}
