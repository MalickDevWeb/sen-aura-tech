/** Module « Marketplace » (prestataires) : déclaration pour le registre. */
import { defineModule, withSiteNav } from "@/shared/shell";

export const marketplaceModule = defineModule({
  id: "marketplace",
  label: "Marketplace",
  toggle: "marketplace",
  apiContext: "prestations",
  pages: [
    {
      tab: "marketplace",
      path: "/marketplace",
      load: () => import(".").then((m) => withSiteNav(m.MarketplaceView, (nav) => ({ currency: nav.currency }))),
    },
  ],
  panels: {
    // Accueil mobile : quelques pros, avec la réservation habituelle (chargé seulement sur mobile)
    "marketplace.apercu-accueil": () => import("./components/HomeProsPreview").then((m) => m.HomeProsPreview),
  },
});
