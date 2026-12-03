/** Module « Accueil » : déclaration pour le registre (chargé à la demande). */
import { defineModule, emit, withSiteNav } from "@/shared/shell";

export const homeModule = defineModule({
  id: "home",
  label: "Accueil",
  apiContext: "contenu",
  pages: [
    {
      tab: "home",
      path: "/",
      load: () =>
        import(".").then((m) =>
          withSiteNav(m.HomePage, (nav) => ({
            onNavigate: nav.navigate,
            onOpenQuoteModal: nav.openQuote,
            onOpenAiDrawer: () => emit("AI_ASSISTANT_OPEN", null),
            currency: nav.currency,
          })),
        ),
    },
  ],
});
