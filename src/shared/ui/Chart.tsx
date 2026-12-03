/**
 * Graphique d'une seule série en SVG, sans bibliothèque (une seule implémentation) :
 *   - variant "area" : courbe + aire (activité, tendance) ;
 *   - variant "bar"  : histogramme (chiffre d'affaires par jour, missions par mois).
 * Le titre de la carte nomme la série : pas de légende. Survol / flèches clavier → infobulle ;
 * tableau des valeurs pour les lecteurs d'écran. Données réelles uniquement (0 si aucune).
 */
// Point d'entrée : le code est rangé dans ./Chart/
export type { ChartPoint } from "./Chart/series";
export { dailySeries } from "./Chart/series";
export type { ChartProps } from "./Chart/Chart";
export { Chart } from "./Chart/Chart";
