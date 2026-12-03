/** Pôles : contenus des 3 pages (solutions, infrastructures, conseil). */
import { SOLUTIONS_POLE } from "./data-solutions";
import { INFRASTRUCTURES_POLE } from "./data-infrastructures";
import { CONSEIL_POLE } from "./data-conseil";
import type { PoleData } from "./types";

/* ---------------- Les trois pôles (un fichier par pôle) ---------------- */

export const POLES: Record<"solutions" | "infrastructures" | "conseil", PoleData> = {
  solutions: SOLUTIONS_POLE,
  infrastructures: INFRASTRUCTURES_POLE,
  conseil: CONSEIL_POLE,
};
