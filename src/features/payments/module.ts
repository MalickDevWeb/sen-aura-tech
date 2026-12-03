/** Module « Paiements » : pages publiques de retour de l'opérateur et d'opérateur simulé (mode démo). */
import { defineModule } from "@/shared/shell";

export const paymentsModule = defineModule({
  id: "payments",
  label: "Paiements",
  apiContext: "paiements",
  pages: [
    { tab: "paiement_retour", path: "/paiement/retour", load: () => import(".").then((m) => m.PaymentReturnPage) },
    {
      tab: "paiement_simulation",
      path: "/paiement/simulation",
      load: () => import(".").then((m) => m.PaymentSimulationPage),
    },
  ],
});
