/** Faux serveur, contexte documents (routes v1) : mes documents, factures (lecture, annulation), vérification publique. */
import type { MockRoute } from "../router";
import { documentsV1Routes as readRoutes } from "./documents/routes";
import { invoiceCancelRoutes } from "./documents/cancel";

export const documentsV1Routes: MockRoute[] = [...readRoutes, ...invoiceCancelRoutes];
