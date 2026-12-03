/**
 * Données des trois pôles de services (Solutions Numériques, Infrastructures Tech,
 * Conseil & Ingénierie). Un seul gabarit — PolePage — les affiche toutes :
 * pour modifier une offre, un texte ou un simulateur, on modifie ces données, pas le composant.
 */
// Point d'entrée : types, estimateurs et contenus rangés dans ./poles/
export type {
  EstimatorField,
  EstimatorValues,
  EstimatorResult,
  PoleEstimator,
  PoleOffer,
  PoleData,
} from "./poles/types";
export { POLES } from "./poles/data";
