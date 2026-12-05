/**
 * Barèmes datés : description d'un barème pour l'écran générique (ScaleVersionsPanel).
 * Chaque barème fournit ses colonnes de valeurs, ses champs de saisie et la construction de l'entrée
 * validée par le schéma zod du contrat (mêmes règles et mêmes messages que le backend).
 */
import type React from "react";
import type { z } from "zod";
import type { ScaleVersionDTO } from "@/services/api/contract/domains/baremes.schemas";
import type { ApiResult } from "@/services/api";
import type { FieldErrors } from "@/shared/validation";

/** Valeurs du formulaire de publication (texte saisi, listes de tranches…). */
export type ScaleFormValues = Record<string, unknown>;

export interface ScaleFieldsProps {
  values: ScaleFormValues;
  set: (key: string, value: unknown) => void;
  errors: FieldErrors;
}

export interface ScaleValueColumn<V> {
  header: string;
  render: (v: V) => React.ReactNode;
}

/** Barème avec une version par portée (origine d'un retrait, formule d'abonnement…). */
export interface ScaleScopes<V> {
  label: string;
  /** Liste fixe, ou déduite des portées présentes dans l'historique (ex. formules d'abonnement). */
  options: ScopeOption[] | ((ids: string[]) => ScopeOption[]);
  of: (v: V) => string;
}

export interface ScopeOption {
  id: string;
  label: string;
}

export interface ScaleDefinition<V extends ScaleVersionDTO> {
  id: string;
  /** Ressource d'équipe du barème (contrat) : publier une version exige ressource × creer. */
  resource: string;
  label: string;
  /** Une phrase : ce que règle ce barème et où il s'applique. */
  description: string;
  values: ScaleValueColumn<V>[];
  scopes?: ScaleScopes<V>;
  list: () => Promise<ApiResult<{ items: V[] }>>;
  publish: (input: never) => Promise<ApiResult<{ item: V }>>;
  /** Schéma du contrat (formulaire ET serveur). */
  schema: z.ZodTypeAny;
  /** Valeurs de départ du formulaire : celles de la version en vigueur. */
  initial: (current: V | null) => ScaleFormValues;
  /** Entrée envoyée au serveur (avant validation zod). */
  toInput: (values: ScaleFormValues, meta: { validFrom: string; scope?: string }) => Record<string, unknown>;
  Fields: React.FC<ScaleFieldsProps>;
  /** Message 422 du contrat (début dans le passé), affiché aussi avant l'envoi. */
  pastMessage: string;
}
