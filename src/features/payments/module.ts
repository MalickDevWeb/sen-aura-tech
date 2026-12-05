/** Module « Paiements » : page publique de retour de l'opérateur (Wave, Orange Money). */
import { defineModule } from "@/shared/shell";

export const paymentsModule = defineModule({
  id: "payments",
  label: "Paiements",
  apiContext: "paiements",
  pages: [
    { tab: "paiement_retour", path: "/paiement/retour", load: () => import(".").then((m) => m.PaymentReturnPage) },
  ],
});
