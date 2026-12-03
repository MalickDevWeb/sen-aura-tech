/**
 * Jeu de données de démonstration (mode démo) : comptes TEST pour chaque rôle, catalogue
 * multi-vendeurs, formations par formateur, prestataires, missions, devis, commandes,
 * ambassadeurs, partenaires, configuration du site (avec les 3 cofondateurs réels).
 *
 * Les dates sont relatives au moment du peuplement pour rester réalistes.
 */
import { DEFAULT_SYSTEM_CONFIG } from "@/config/system-config";
import type { CartItemDTO } from "../../contract/types";
// Point d'entrée : les données sont rangées par sujet dans ./seed/
export { buildSeed } from "./seed/build";
