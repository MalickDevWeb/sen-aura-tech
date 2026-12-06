/** Module « Partenaires & écosystème » : déclaration pour le registre. */
import { defineModule, withSiteNav } from "@/shared/shell";

export const partnersModule = defineModule({
  id: "partners",
  label: "Partenaires & écosystème",
  toggle: "partenaires",
  apiContext: "partenaires",
  pages: [
    {
      tab: "ecosystem",
      path: "/ecosysteme",
      load: () =>
        import(".").then((m) =>
          withSiteNav(m.PartnersEcosystemPage, (nav) => ({ currency: nav.currency, onOpenQuoteModal: nav.openQuote })),
        ),
    },
    { tab: "cofondateur", path: "/equipe", load: () => import(".").then((m) => m.CofounderProfilePage) },
  ],
  panels: {
    "partenaires.ma-candidature": () => import(".").then((m) => m.MyPartnerApplicationPanel),
    "partenaires.candidature": () => import(".").then((m) => m.RegisterPartnerModal),
  },
});
