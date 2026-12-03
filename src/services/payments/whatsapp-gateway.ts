/**
 * Adaptateur de paiement « WhatsApp manuel » (actuel) : le client envoie le récapitulatif prérempli à
 * SEN AURA TECH, qui lui transmet le lien Wave / Orange Money et confirme le paiement dans l'administration.
 */
import { supportWhatsAppLink } from "@/services/notifications/contact";
import {
  coursePaymentMessage,
  expressOrderMessage,
  invoicePaymentMessage,
  orderPaymentMessage,
} from "@/services/notifications/messages/payments";
import type { PaymentGateway, PaymentRequest } from "./gateway";

function messageFor(r: PaymentRequest): string {
  const phone = r.customer.phone || "";
  switch (r.purpose) {
    case "ORDER":
      return orderPaymentMessage({
        orderId: r.reference,
        customerName: r.customer.name,
        customerPhone: phone,
        address: r.deliveryAddress || "",
        totalFCFA: r.amountFCFA,
        items: r.items || [],
      });
    case "EXPRESS_ORDER":
      return expressOrderMessage({
        productName: r.description || r.items?.[0]?.name || "Produit",
        productPrice: r.amountFCFA,
        customerName: r.customer.name,
        customerPhone: phone,
        deliveryCity: r.deliveryAddress || "",
        orderRef: r.reference,
      });
    case "COURSE":
      return coursePaymentMessage({
        courseTitle: r.description || "Formation",
        priceFCFA: r.amountFCFA,
        studentName: r.customer.name,
        studentPhone: phone,
        level: r.level,
        enrollmentRef: r.reference,
      });
    case "INVOICE":
      return invoicePaymentMessage({
        invoiceNumber: r.reference,
        clientName: r.customer.name,
        totalFCFA: r.amountFCFA,
        description: r.description,
      });
  }
}

export const whatsappManualGateway: PaymentGateway = {
  id: "whatsapp-manual",
  async start(request) {
    return {
      mode: "manual",
      url: supportWhatsAppLink(messageFor(request)),
      instructions:
        "Envoyez le message prérempli sur WhatsApp : notre équipe vous transmet le lien Wave ou Orange Money et confirme votre paiement.",
    };
  },
};
