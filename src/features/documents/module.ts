/**
 * Module « Documents officiels » : page publique de vérification des factures (QR code imprimé) et panneau
 * « Mes documents » prêté aux espaces connectés (<ModulePanel id="documents.mes-documents" />).
 */
import { defineModule } from "@/shared/shell";

export const documentsModule = defineModule({
  id: "documents",
  label: "Documents officiels",
  apiContext: "support",
  pages: [
    {
      tab: "verification_facture",
      path: "/factures/verification",
      load: () => import(".").then((m) => m.InvoiceVerificationPage),
    },
  ],
  panels: {
    "documents.mes-documents": () => import(".").then((m) => m.MyDocumentsPanel),
  },
});
