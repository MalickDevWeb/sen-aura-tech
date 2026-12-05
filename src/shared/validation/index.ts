/**
 * Validation partagée — formulaires + contrat API.
 * Règle : chaque formulaire valide avec un schéma construit à partir de ces briques ; le backend revalide la
 * requête avec les mêmes règles et les mêmes messages (400 + `fieldErrors` si invalide).
 */
export * from "./fields";
export * from "./form";
export { z } from "zod";
