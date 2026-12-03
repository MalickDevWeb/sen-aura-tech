/**
 * Paiements — point d'entrée unique pour les écrans.
 *
 * - Objets dont le serveur connaît le paiement (commande, inscription Academy…) : `initiateServerPayment()` puis
 *   `followPaymentStart()`. Le MODE (manuel au numéro marchand, ou automatique chez Wave / Orange Money) ne dépend
 *   d'aucune variable du navigateur : il vient de la configuration de l'administration (GET /api/v1/paiements/moyens),
 *   appliquée par le serveur à chaque initiation. Composant prêt à l'emploi : `PaymentStep` (@/shared/components/payment).
 * - `startPayment()` : message WhatsApp prérempli construit dans le navigateur, pour les objets que le serveur
 *   ne suit pas encore (facture saisie à la main). `setPaymentGateway()` permet de le remplacer (tests).
 */
import { appStorage } from "@/shared/storage";
import { navigateExternal, openExternal } from "@/services/notifications/contact";
import type { PaymentGateway, PaymentRequest, PaymentStart } from "./gateway";
import { whatsappManualGateway } from "./whatsapp-gateway";

export * from "./gateway";
export * from "./methods";
export { whatsappManualGateway } from "./whatsapp-gateway";
export {
  initiateServerPayment,
  serverPaymentGateway,
  toGatewayStatus,
  type ServerPaymentStart,
} from "./server-gateway";

let override: PaymentGateway | null = null;

/** Adaptateur des paiements suivis dans le navigateur (WhatsApp manuel, sauf remplacement). */
export function getPaymentGateway(): PaymentGateway {
  return override ?? whatsappManualGateway;
}

/** Remplace l'adaptateur (tests, démonstration d'un nouveau prestataire). */
export function setPaymentGateway(gateway: PaymentGateway | null): void {
  override = gateway;
}

/**
 * Effectue l'étape suivante : redirection vers la page de paiement (opérateur, ou page simulée du site en démo),
 * ou ouverture de la conversation WhatsApp préremplie.
 */
export function followPaymentStart(start: PaymentStart | { mode: string; url: string }): void {
  if (start.mode === "redirect") {
    // Adresse du site (opérateur simulé du mode démo) : même onglet ; sinon page https de l'opérateur.
    if (start.url.startsWith("/") && typeof window !== "undefined") window.location.assign(start.url);
    else navigateExternal(start.url);
  } else openExternal(start.url);
}

/** Lance le paiement local (WhatsApp prérempli) et effectue l'étape suivante. */
export async function startPayment(request: PaymentRequest): Promise<PaymentStart> {
  const start = await getPaymentGateway().start(request);
  followPaymentStart(start);
  return start;
}

/* ---------------- Retour de l'opérateur ---------------- */

const PENDING_KEY = "sat_payment_pending";

/** Paiement en cours, gardé pour l'onglet (le payeur sans compte retrouve son suivi grâce à son téléphone). */
export interface PendingPayment {
  paymentId: string;
  phone?: string;
  /** Objet payé : sert au lien « Voir ma commande / mon inscription » */
  purpose?: string;
  objectReference?: string;
}

export function rememberPendingPayment(p: PendingPayment): void {
  appStorage.session.setJSON(PENDING_KEY, p);
}

export function pendingPayment(paymentId: string): PendingPayment | null {
  const p = appStorage.session.getJSON<PendingPayment | null>(PENDING_KEY, null);
  return p && p.paymentId === paymentId ? p : null;
}
