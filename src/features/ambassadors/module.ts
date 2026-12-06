/** Module « Ambassadeurs » : déclaration pour le registre. */
import { defineModule, withSiteNav } from "@/shared/shell";

export const ambassadorsModule = defineModule({
  id: "ambassadors",
  label: "Ambassadeurs",
  toggle: "ambassadeurs",
  apiContext: "ambassadeurs",
  pages: [
    {
      tab: "ambassadeur",
      path: "/ambassadeurs",
      load: () =>
        import(".").then((m) =>
          withSiteNav(m.AmbassadorPublicPage, (nav) => ({
            currency: nav.currency,
            onNavigateToDashboard: () => nav.navigate("dashboard"),
            onOpenQuoteModal: nav.openQuote,
          })),
        ),
    },
  ],
  panels: {
    "ambassadeurs.ma-candidature": () => import(".").then((m) => m.MyAmbassadorApplicationPanel),
  },
});
