import type React from "react";

export interface FilterOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
  count?: number;
}

export interface FilterGroup {
  id: string;
  title: string;
  options: FilterOption[];
  /** Valeur sélectionnée ("" = tout) */
  value: string;
  onChange: (value: string) => void;
  /** Icône du titre du groupe */
  icon?: React.ReactNode;
  /** Champ de recherche dans le groupe (par défaut : dès 7 options) */
  searchable?: boolean;
  searchPlaceholder?: string;
}
