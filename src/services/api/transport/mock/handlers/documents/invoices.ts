/**
 * Faux serveur, contexte documents : factures enregistrées (stock commun `domainA(db).invoices`), informations du
 * vendeur, factures de démonstration des commandes de démo et outils de lecture.
 */
import { invoiceVerificationUrl } from "@/shared/routes";
import { commit, type MockDbData, type MockOrder } from "../../db";
import { domainA, nextNumber, type DomainA, type StoredInvoice } from "../quotes/shared";
import { currentFiscal } from "../baremes/state";

/** Informations du vendeur : réglages de l'admin (jamais de NINEA / RCCM d'exemple). */
export function sellerInfoFrom(db: MockDbData): StoredInvoice["sellerInfo"] {
  const site = (db.config?.site ?? {}) as {
    legal?: Record<string, string>;
    contacts?: Record<string, string>;
    branding?: Record<string, string>;
  };
  return {
    companyName: [site.legal?.companyName || "SEN AURA TECH", site.legal?.legalForm].filter(Boolean).join(" "),
    tagline: site.branding?.tagline || "INNOVER • CONNECTER • TRANSFORMER",
    address: site.legal?.headOffice || site.contacts?.address || "",
    phone: site.contacts?.whatsapp || site.contacts?.phone || "+221 70 533 46 11",
    email: site.contacts?.email || "",
    website: "www.senauratech.com",
    ninea: site.legal?.ninea || "",
    rccm: site.legal?.rccm || "",
  };
}

/** Conversions au taux du barème fiscal en vigueur (figées dans la facture émise). */
export const eurOf = (db: MockDbData, fcfa: number) => Math.round((fcfa / currentFiscal(db).eurRateFCFA) * 100) / 100;
export const usdOf = (db: MockDbData, fcfa: number) => Math.round((fcfa / currentFiscal(db).usdRateFCFA) * 100) / 100;
const PAYMENT_LABELS: Record<string, string> = { wave: "WAVE", orange_money: "ORANGE_MONEY", free_money: "FREE_MONEY" };

const statusOf = (order: MockOrder): StoredInvoice["paymentStatus"] =>
  order.paymentStatus === "SUCCES" ? "PAYEE" : order.paymentStatus === "ECHEC" ? "ANNULEE" : "EN_ATTENTE";

function invoiceForOrder(db: MockDbData, order: MockOrder, invoiceNumber: string): StoredInvoice {
  const owner = db.users.find((u) => u.id === order.userId);
  const total = order.totalFCFA;
  // TVA du barème fiscal en vigueur, incluse dans les prix boutique (TTC), figée dans la facture.
  const vatRate = currentFiscal(db).vatRate;
  const subtotal = Math.round(total / (1 + vatRate / 100));
  return {
    invoiceNumber,
    transactionRef: `TXN-${order.id}`,
    issueDate: order.createdAt || new Date().toISOString(),
    paymentStatus: statusOf(order),
    documentType: "BOUTIQUE",
    sellerInfo: sellerInfoFrom(db),
    clientInfo: {
      name: order.userName || owner?.fullName || "Client",
      phone: owner?.phone || "",
      email: owner?.email || undefined,
      address: order.shippingAddress || undefined,
    },
    items: order.items.map((it) => ({
      description: it.product.name || "Article",
      quantity: it.quantity,
      unitPriceFCFA: it.product.priceFCFA,
      totalFCFA: it.product.priceFCFA * it.quantity,
    })),
    subtotalFCFA: subtotal,
    vatRate,
    vatFCFA: total - subtotal,
    totalFCFA: total,
    totalEUR: eurOf(db, total),
    totalUSD: usdOf(db, total),
    paymentMethod: PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod.toUpperCase(),
    notes: `Commande ${order.id} — document de démonstration, non valable comme facture fiscale.`,
    verificationUrl: invoiceVerificationUrl(invoiceNumber),
    ownerId: order.userId || "",
    sourceId: order.id,
    createdAt: order.createdAt || new Date().toISOString(),
  };
}

/**
 * Stock des factures. Simule l'émission automatique des factures de commande (événement « commande payée » côté
 * backend) : chaque commande payée reçoit sa facture une fois, et le statut de paiement suit celui de la commande.
 */
export function invoiceStore(db: MockDbData): MockDbData & DomainA {
  const d = domainA(db);
  let changed = false;
  const bySource = new Map(d.invoices.filter((i) => i.sourceId).map((i) => [i.sourceId, i]));
  const orders = [...d.orders].sort((a, b) => (Date.parse(a.createdAt) || 0) - (Date.parse(b.createdAt) || 0));
  for (const order of orders) {
    const existing = bySource.get(order.id);
    if (existing) {
      // ANNULEE est final (machine à états de la facture) : une facture annulée ne redevient jamais due ni payée.
      if (existing.paymentStatus !== "ANNULEE" && existing.paymentStatus !== statusOf(order)) {
        existing.paymentStatus = statusOf(order);
        changed = true;
      }
      continue;
    }
    // Facture émise à CommandePayee seulement (une par commande) : rien tant que le paiement n'est pas confirmé.
    if (!order.userId || order.paymentStatus !== "SUCCES") continue;
    const number = nextNumber(
      "FAC",
      d.invoices.map((i) => i.invoiceNumber),
    );
    d.invoices.push(invoiceForOrder(d, order, number));
    changed = true;
  }
  if (changed) {
    d.invoices.sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0));
    commit();
  }
  return d;
}

/** Facture par numéro (casse ignorée). */
export function findInvoice(db: MockDbData, invoiceNumber: string): StoredInvoice | undefined {
  const wanted = invoiceNumber.trim().toUpperCase();
  return invoiceStore(db).invoices.find((i) => i.invoiceNumber.toUpperCase() === wanted);
}

/** Forme publique d'une facture (sans les champs internes du faux serveur). */
export function invoiceDTO(invoice: StoredInvoice) {
  const { ownerId: _o, sourceId: _s, createdAt: _c, ...dto } = invoice;
  return dto;
}

/** « Awa Ndiaye » → « A. Ndiaye » ; « Teranga » → « T. » (rien de plus sur une page publique). */
export function abbreviateName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "—";
  const initial = `${parts[0].charAt(0).toUpperCase()}.`;
  return parts.length > 1 ? `${initial} ${parts[parts.length - 1]}` : initial;
}
