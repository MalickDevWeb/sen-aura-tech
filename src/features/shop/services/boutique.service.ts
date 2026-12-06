import { shopApi } from "@/services/api/endpoints/shop";
import type { ProductDTO } from "@/services/api/contract/types";

export const boutiqueService = {
  /**
   * Produits publiés. Serveur injoignable ou trop lent (après un second essai patient) : erreur levée, pour que
   * l'écran affiche « Connexion lente » et « Réessayer » au lieu d'un faux catalogue vide.
   */
  async fetchProducts(): Promise<ProductDTO[]> {
    const res = await shopApi.listProducts();
    if (!res.ok) throw new Error(res.error || "Catalogue indisponible.");
    return (res.data?.products || []).filter(Boolean);
  },
};
