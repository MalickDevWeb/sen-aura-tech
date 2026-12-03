/** Modèles de messages : paiements (commande, commande express, formation, facture) et demande de devis. */

const fcfa = (n: number) => `${Math.round(Number(n) || 0).toLocaleString("fr-FR")} FCFA`;

export interface OrderMessageInput {
  orderId: string;
  customerName: string;
  customerPhone: string;
  address: string;
  totalFCFA: number;
  items: { name: string; quantity: number; priceFCFA: number }[];
}

export function orderPaymentMessage(p: OrderMessageInput): string {
  const items = p.items
    .map((it) => `  ▫️ ${it.name} (x${it.quantity}) - ${fcfa(it.priceFCFA * it.quantity)}`)
    .join("\n");
  return `🛒 *SEN AURA TECH - NOUVELLE COMMANDE & PAIEMENT*

Bonjour l'équipe SEN AURA TECH,
Je souhaite finaliser et payer ma commande :

📦 *Référence :* *${p.orderId}*
👤 *Client :* ${p.customerName}
📞 *Téléphone :* ${p.customerPhone}
📍 *Livraison :* ${p.address}

📋 *Détail des Articles :*
${items}

💰 *TOTAL À PAYER :* *${fcfa(p.totalFCFA)}*

💳 *Mode de Règlement :* Wave / Orange Money direct sur WhatsApp
Merci de m'envoyer le lien Wave / QR code ou les instructions de confirmation de paiement !`;
}

export function expressOrderMessage(p: {
  productName: string;
  productPrice: number;
  customerName: string;
  customerPhone: string;
  deliveryCity: string;
  orderRef: string;
}): string {
  return `🛍️ *COMMANDE EXPRESS - SEN AURA TECH*

Bonjour l'équipe SEN AURA TECH,
Je souhaite commander immédiatement le produit suivant :

📦 *Produit :* *${p.productName}*
💰 *Montant :* *${fcfa(p.productPrice)}*
🔖 *Réf Commande :* ${p.orderRef}

👤 *Nom :* ${p.customerName}
📞 *Téléphone :* ${p.customerPhone}
📍 *Ville de livraison :* ${p.deliveryCity}

💳 *Mode de Règlement :* Paiement Mobile WhatsApp (Wave / Orange Money)
Merci de m'envoyer le lien Wave / QR code ou les modalités de paiement pour finaliser ma commande !`;
}

export function coursePaymentMessage(p: {
  courseTitle: string;
  priceFCFA: number;
  studentName: string;
  studentPhone: string;
  level?: string;
  enrollmentRef: string;
}): string {
  return `🎓 *SEN AURA ACADEMY - INSCRIPTION & PAIEMENT FORMATION*

Bonjour l'équipe SEN AURA ACADEMY,
Je souhaite m'inscrire et régler les frais de la formation suivante :

📚 *Formation :* *${p.courseTitle}*
${p.level ? `🎯 *Niveau :* ${p.level}\n` : ""}💰 *Frais d'inscription :* *${fcfa(p.priceFCFA)}*
🔖 *Réf Inscription :* ${p.enrollmentRef || "à confirmer par l'équipe"}

👤 *Apprenant(e) :* ${p.studentName}
📞 *Téléphone :* ${p.studentPhone}

💳 *Paiement Mobile Exclusif :* Wave / Orange Money via WhatsApp
Merci de m'envoyer les coordonnées de paiement Wave / OM pour valider mon accès aux cours et obtenir mes accès à la plateforme !`;
}

export function invoicePaymentMessage(p: {
  invoiceNumber: string;
  clientName: string;
  totalFCFA: number;
  description?: string;
}): string {
  return `🧾 *SEN AURA TECH - RÈGLEMENT DE FACTURE*

Bonjour l'équipe SEN AURA TECH,
Je souhaite régler la facture officielle suivante :

📄 *N° Facture :* *${p.invoiceNumber}*
👤 *Client :* ${p.clientName}
${p.description ? `📋 *Objet :* ${p.description}\n` : ""}💰 *Montant Total :* *${fcfa(p.totalFCFA)}*

💳 *Mode de Règlement :* Paiement Mobile WhatsApp (Wave / Orange Money)
Merci de me transmettre le lien Wave ou QR code de paiement afin que je vous renvoie la capture de confirmation.`;
}

export function quoteRequestMessage(p: {
  quoteId: string;
  serviceTitle: string;
  pole: string;
  clientName: string;
  clientPhone: string;
  budgetFCFA: number;
  region: string;
}): string {
  return `💼 *SEN AURA TECH - DEMANDE DE DEVIS & PROJET*

Bonjour l'équipe SEN AURA TECH,
Je vous contacte concernant une demande de projet / devis :

🏷️ *Pôle :* ${p.pole}
📋 *Service / Projet :* *${p.serviceTitle}*
💰 *Budget Estimé :* *${fcfa(p.budgetFCFA)}*
🔖 *Réf Devis :* ${p.quoteId}

👤 *Client :* ${p.clientName}
📞 *Téléphone :* ${p.clientPhone}
📍 *Localisation :* ${p.region}

💳 *Paiement & Validation :* Mobile (Wave / Orange Money direct sur WhatsApp)
Merci de me contacter pour discuter des détails techniques et de la mise en œuvre.`;
}
