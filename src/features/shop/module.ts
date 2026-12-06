/** Module « Boutique » : déclaration pour le registre. */
import { defineModule, withSiteNav } from "@/shared/shell";

export const shopModule = defineModule({
  id: "shop",
  label: "Boutique",
  toggle: "boutique",
  apiContext: "commerce",
  pages: [
    {
      tab: "boutique",
      path: "/boutique",
      chrome: "shop",
      load: () =>
        import(".").then((m) =>
          withSiteNav(m.BoutiqueView, (nav) => ({ onOpenCart: nav.openCart, currency: nav.currency })),
        ),
    },
    // « Ouvrir ma boutique » : page légère, chargée seule (sans le code du catalogue)
    { tab: "vendre", path: "/vendre", load: () => import("./pages/SellPage").then((m) => m.SellPage) },
  ],
  panels: {
    // Accueil mobile : quelques produits (chargé seulement sur mobile)
    "shop.apercu-accueil": () => import("./components/HomeProductsPreview").then((m) => m.HomeProductsPreview),
  },
});
