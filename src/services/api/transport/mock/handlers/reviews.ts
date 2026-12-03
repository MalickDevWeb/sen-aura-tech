/**
 * Faux serveur — domaine AVIS (contrat : contract/domains/reviews.ts ; règles : domains/avis).
 * - le client note ce qui le concerne et qui est terminé (une fois par élément) ;
 * - la note publique du professionnel est recalculée (fiche marketplace, formation) ;
 * - l'admin voit l'indice de fiabilité de chaque professionnel et peut masquer un avis abusif.
 */
export { reviewsRoutes } from "./reviews/routes";
