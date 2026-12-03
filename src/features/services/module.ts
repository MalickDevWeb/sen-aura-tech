/** Module « Services » (pôles d'expertise) : déclaration pour le registre. */
import { defineModule, withSiteNav } from "@/shared/shell";

export const servicesModule = defineModule({
  id: "services",
  label: "Services",
  apiContext: "prestations",
  pages: [
    { tab: "services", path: "/services", load: () => import(".").then((m) => m.ServicesOverviewPage) },
    {
      tab: "solutions_numeriques",
      path: "/solutions-numeriques",
      load: () =>
        import(".").then((m) =>
          withSiteNav(m.SolutionsNumeriquesPage, (nav) => ({
            onOpenQuoteModal: nav.openQuote,
            currency: nav.currency,
          })),
        ),
    },
    {
      tab: "infrastructures_techniques",
      path: "/infrastructures",
      load: () =>
        import(".").then((m) =>
          withSiteNav(m.InfrastructuresTechniquesPage, (nav) => ({
            onOpenQuoteModal: nav.openQuote,
            currency: nav.currency,
          })),
        ),
    },
    {
      tab: "conseil",
      path: "/conseil-ingenierie",
      load: () =>
        import(".").then((m) =>
          withSiteNav(m.ConseilPage, (nav) => ({ onOpenQuoteModal: nav.openQuote, currency: nav.currency })),
        ),
    },
  ],
});
