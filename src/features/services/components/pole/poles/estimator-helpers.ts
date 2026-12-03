/** Pôles : lecture typée des valeurs saisies dans les estimateurs. */
import type { EstimatorValues } from "./types";

export const num = (v: EstimatorValues[string]) => Number(v) || 0;
export const str = (v: EstimatorValues[string]) => String(v ?? "");
export const list = (v: EstimatorValues[string]) => (Array.isArray(v) ? v : []);
