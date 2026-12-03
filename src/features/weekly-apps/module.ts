/** Module « Une semaine, une solution » : déclaration pour le registre. */
import { defineModule, withSiteNav } from "@/shared/shell";

export const weeklyAppsModule = defineModule({
  id: "weekly-apps",
  label: "Une semaine, une solution",
  toggle: "weeklyApps",
  apiContext: "contenu",
  pages: [
    {
      tab: "une_semaine_une_solution",
      path: "/une-semaine-une-solution",
      load: () =>
        import(".").then((m) =>
          withSiteNav(m.UneSemaineUneSolutionSection, (nav) => ({
            onNavigate: nav.navigate,
            onOpenQuoteModal: nav.openQuote,
          })),
        ),
    },
  ],
});
