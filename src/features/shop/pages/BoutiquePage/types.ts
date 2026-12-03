import type { useBoutique } from "../../hooks/useBoutique";

/** Types partagés de la page Boutique. */
export type BoutiqueState = ReturnType<typeof useBoutique>;
export type BoutiqueFilters = BoutiqueState["filters"];
