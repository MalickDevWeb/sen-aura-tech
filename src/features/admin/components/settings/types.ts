/**
 * Schéma déclaratif de la Configuration Super Admin.
 * Chaque section (Branding, Contacts, Vitrine…) est décrite par des données :
 * groupes de champs + collections d'éléments. Le rendu est assuré une seule fois
 * par SettingsShell / SettingsSectionView / SettingsFields / SettingsCollection.
 */
import type { LucideIcon } from "lucide-react";
import type { SystemConfig } from "@/config/system-config";
import type { SettingsTarget } from "./SettingsNavContext";

/** Valeur d'un champ, lue/écrite par chemin ("branding.topBanner.text"). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type FieldValue = any;

interface BaseField {
  /** Chemin dans l'objet édité (config complète, ou élément d'une collection) */
  path: string;
  label: string;
  hint?: string;
  /** Occupe toute la largeur de la grille */
  wide?: boolean;
  required?: boolean;
  readOnly?: boolean;
  httpsOnly?: boolean;
  /**
   * Écriture personnalisée (ex. lien WhatsApp recopié dans plusieurs clés).
   * Par défaut : écriture au chemin `path`.
   */
  apply?: (config: SystemConfig, value: FieldValue) => SystemConfig;
}

export type FieldDef =
  | (BaseField & {
      kind: "text";
      type?: "text" | "email" | "url" | "tel";
      placeholder?: string;
      transform?: (v: string) => string;
    })
  | (BaseField & { kind: "textarea"; rows?: number; placeholder?: string })
  | (BaseField & { kind: "number"; suffix?: string; min?: number; max?: number; step?: number })
  | (BaseField & {
      kind: "toggle";
      /** Bouton « Personnaliser » à côté de l'interrupteur : ouvre les réglages de ce service */
      customize?: SettingsTarget;
    })
  | (BaseField & { kind: "academy-course"; titlePath: string })
  | (BaseField & { kind: "select"; options: { value: string; label: string }[] })
  | (BaseField & { kind: "datetime" })
  | (BaseField & {
      kind: "image";
      folder: string;
      presets?: { label: string; url: string }[];
      shape?: "square" | "wide";
    })
  | (BaseField & { kind: "images"; folder: string; maxItems?: number })
  | (BaseField & { kind: "list"; placeholder?: string })
  | (BaseField & { kind: "multi"; options: string[] });

/** Mention affichée sur un groupe (ex. « Non affiché actuellement »). */
export interface GroupNote {
  badge: string;
  text?: string;
}

export interface CollectionFlag {
  key: string;
  /** Libellé quand l'option est active / inactive */
  onLabel: string;
  offLabel: string;
  icon: LucideIcon;
  /** Une valeur absente compte comme active (ex. `active !== false`) */
  defaultOn?: boolean;
  /** Badge affiché sur la carte quand l'option est active (sinon badge « offLabel ») */
  showWhenOn?: boolean;
}

export interface CollectionSummary {
  title: string;
  subtitle?: string;
  image?: string;
  meta?: string;
  prefix?: string;
}

export interface CollectionDef {
  /** Chemin du tableau dans la config */
  path: string;
  /** Nom d'un élément, au singulier (« membre », « solution ») */
  itemName: string;
  addLabel: string;
  empty: { title: string; text?: string };
  /** Champs du formulaire d'édition (chemins relatifs à l'élément) */
  fields: FieldDef[];
  fieldsFor?: (config: SystemConfig) => FieldDef[];
  newItem: (items: FieldValue[]) => FieldValue;
  newItemFor?: (items: FieldValue[], config: SystemConfig) => FieldValue;
  summary: (item: FieldValue) => CollectionSummary;
  flags?: CollectionFlag[];
  reorder?: boolean;
  duplicate?: (item: FieldValue, items: FieldValue[]) => FieldValue;
  /** Préparation d'un élément avant édition (valeurs par défaut) */
  prepare?: (item: FieldValue) => FieldValue;
  /** Préparation juste avant validation et enregistrement */
  prepareSave?: (item: FieldValue, items: FieldValue[]) => FieldValue;
  /** Normalisation après ajout / déplacement (ex. réattribuer `order`) */
  normalize?: (items: FieldValue[]) => FieldValue[];
  dialogSize?: "md" | "lg" | "xl";
}

export interface GroupDef {
  title: string;
  description?: string;
  note?: GroupNote;
  /** Interrupteur affiché dans l'en-tête du groupe */
  toggle?: FieldDef & { kind: "toggle" };
  fields?: FieldDef[];
  collection?: CollectionDef;
  /** Liens vers d'autres réglages du même sujet (ex. contenus de l'accueil, catalogue) */
  links?: (SettingsTarget & { label: string })[];
}

export interface SectionTab {
  id: string;
  label: string;
  groups: GroupDef[];
}

export interface SectionDef {
  id: string;
  label: string;
  icon: LucideIcon;
  description: string;
  /** Racines de config couvertes (détection des modifications) */
  roots: string[];
  groups?: GroupDef[];
  tabs?: SectionTab[];
}
