/**
 * Facture officielle d'une commande boutique : numéro + ouverture de la fenêtre de facture
 * (OfficialInvoiceModal exposée par App via `window.__openOfficialInvoice`, qui gère le PDF).
 * Une seule implémentation, utilisée par « Mes commandes » et « Mes factures ».
 */
import type { ClientOrderDTO } from "@/services/api/contract/domains/workspace";
import { getSession } from "@/shared/shell";

/** TVA Sénégal appliquée sur les prix boutique TTC. */
const VAT_RATE = 0.18;

export const invoiceNumberForOrder = (order: { id: string; createdAt?: string }) => {
  const year = new Date(order.createdAt || Date.now()).getFullYear();
  const ref =
    String(order.id)
      .replace(/[^0-9]/g, "")
      .slice(-6) || String(order.id).slice(-6).toUpperCase();
  return `FAC-${year}-${ref}`;
};

export const canOpenInvoice = () =>
  typeof window !== "undefined" && typeof (window as any).__openOfficialInvoice === "function";

export function openOrderInvoice(order: ClientOrderDTO) {
  if (!canOpenInvoice() || !order) return;
  const total = order.totalFCFA;
  const subtotal = Math.round(total / (1 + VAT_RATE));
  (window as any).__openOfficialInvoice({
    invoiceNumber: invoiceNumberForOrder(order),
    transactionRef: order.id,
    issueDate: order.createdAt,
    paymentStatus:
      order.paymentStatus === "SUCCES" ? "PAYEE" : order.paymentStatus === "ECHEC" ? "ANNULEE" : "EN_ATTENTE",
    clientInfo: {
      name: order.userName || getSession().user.fullName,
      phone: getSession().user.phone || "", // le contrat OrderDTO ne porte pas de téléphone client
      email: getSession().user.email,
      address: order.shippingAddress,
    },
    items: order.items.map((it) => ({
      description: it.product.name || "Article",
      quantity: it.quantity,
      unitPriceFCFA: it.product.priceFCFA,
      totalFCFA: it.product.priceFCFA * it.quantity,
    })),
    subtotalFCFA: subtotal,
    vatFCFA: total - subtotal,
    totalFCFA: total,
    paymentMethod: order.paymentMethod.toUpperCase(),
  });
}
