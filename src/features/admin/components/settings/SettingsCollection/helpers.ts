/** Éditeur de liste : état d'un drapeau (actif par défaut ou non) sur un élément. */
import type { FieldValue } from "../types";

export const isOn = (item: FieldValue, key: string, defaultOn?: boolean) =>
  defaultOn ? item?.[key] !== false : !!item?.[key];
