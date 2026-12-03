import { shopApi } from "@/services/api/endpoints/shop";
import type { ProductDTO } from "@/services/api/contract/types";

export const boutiqueService = {
  /** Produits publiés ; liste vide si le serveur est injoignable (l'écran affiche alors son état vide). */
  async fetchProducts(): Promise<ProductDTO[]> {
    const res = await shopApi.listProducts();
    if (!res.ok) {
      console.warn("Boutique : catalogue indisponible :", res.error);
      return [];
    }
    return (res.data?.products || []).filter(Boolean);
  },
};
