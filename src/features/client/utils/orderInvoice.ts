/**
 * Facture officielle d'une commande boutique : numéro + ouverture de la fenêtre de facture
 * (OfficialInvoiceModal exposée par App via `window.__openOfficialInvoice`, qui gère le PDF).
 * Une seule implémentation, utilisée par « Mes commandes » et « Mes factures ».
 */
import { store } from "@/shared/state/store";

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

export function openOrderInvoice(order: any) {
  if (!canOpenInvoice() || !order) return;
  const total = Number(order.totalFCFA) || 0;
  const subtotal = Math.round(total / (1 + VAT_RATE));
  (window as any).__openOfficialInvoice({
    invoiceNumber: invoiceNumberForOrder(order),
    transactionRef: order.id,
    issueDate: order.createdAt,
    paymentStatus:
      order.paymentStatus === "SUCCES" ? "PAYEE" : order.paymentStatus === "ECHEC" ? "ANNULEE" : "EN_ATTENTE",
    clientInfo: {
      name: order.userName || store.currentUser.fullName,
      phone: order.userPhone || store.currentUser.phone || "",
      email: store.currentUser.email,
      address: order.shippingAddress,
    },
    items: (order.items || []).map((it: any) => ({
      description: it.product?.name ?? it.name ?? "Article",
      quantity: it.quantity,
      unitPriceFCFA: it.product?.priceFCFA ?? it.priceFCFA ?? 0,
      totalFCFA: (it.product?.priceFCFA ?? it.priceFCFA ?? 0) * (it.quantity || 1),
    })),
    subtotalFCFA: subtotal,
    vatFCFA: total - subtotal,
    totalFCFA: total,
    paymentMethod: String(order.paymentMethod || "").toUpperCase(),
  });
}
