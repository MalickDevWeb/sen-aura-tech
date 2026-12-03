/**
 * Validation partagée — formulaires + faux serveur + contrat API.
 * Règle : chaque formulaire valide avec un schéma construit à partir de ces briques, et le handler mock de la
 * route revalide la requête avec LE MÊME schéma (400 + `fieldErrors` si invalide).
 */
export * from "./fields";
export * from "./form";
export { z } from "zod";
