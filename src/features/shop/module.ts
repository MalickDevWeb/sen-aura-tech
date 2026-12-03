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
  ],
});
