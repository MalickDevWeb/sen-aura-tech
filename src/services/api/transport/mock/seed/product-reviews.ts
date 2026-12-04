/**
 * Données de démo : nombre d'avis publiés par produit (le stockage démo ne contient pas les avis produits
 * eux-mêmes). Un produit absent de la liste n'a pas d'avis : sa note n'est pas affichée.
 */
import { type MockProduct } from "../db";

const DEMO_REVIEWS_COUNT: Record<string, number> = {
  "PROD-ST-001": 24,
  "PROD-ST-002": 18,
  "PROD-ST-003": 11,
  "PROD-ST-004": 7,
  "PROD-FE-001": 32,
  "PROD-FE-002": 9,
  "PROD-FE-003": 15,
  "PROD-FE-004": 6,
};

/** Ajoute le nombre d'avis de démo aux produits notés. */
export function withDemoReviewsCount(products: MockProduct[]): MockProduct[] {
  return products.map((p) => (DEMO_REVIEWS_COUNT[p.id] ? { ...p, reviewsCount: DEMO_REVIEWS_COUNT[p.id] } : p));
}
