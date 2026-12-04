/**
 * Faux serveur — DEVIS : effets du cycle d'un devis sur les autres contextes, simulés comme le feront les
 * événements du backend (DevisAccepte, DevisAnnule, PaiementConfirme, PaiementRembourse) :
 *   - règlement du devis (paymentStatus, paidAt) lu du paiement attendu de l'objet QUOTE ;
 *   - partenaire apporteur (partnerCode) : projet partenaire EN_COURS à l'acceptation, ANNULE avec le devis ;
 *   - annulation : missions pas encore commencées annulées.
 * Références : api/contracts/v1/devis.yaml (M8, M14, M21) et partenaires.yaml.
 */
import type { QuoteDTO } from "../../../../contract/domains/quotes";
import type { PaymentDTO } from "../../../../contract/domains/payments.schemas";
import type { MockDbData, MockMission, MockPartner } from "../../db";
import { currentPartnerCommission } from "../baremes/state";
import { nextNumber } from "./shared";

/** Devis tel que stocké : un devis « supprimé » est archivé (caché des listes, jamais effacé). */
export type StoredQuote = QuoteDTO & { archivedAt?: string };

const quotesOf = (d: MockDbData) => d.quotes as StoredQuote[];

/** Devis visibles (hors archivés). */
export const liveQuotes = (d: MockDbData) => quotesOf(d).filter((q) => !q.archivedAt);

/* ---------------- Règlement (projection du paiement attendu) ---------------- */

const PAYMENT_TO_QUOTE: Partial<Record<PaymentDTO["status"], NonNullable<QuoteDTO["paymentStatus"]>>> = {
  CONFIRME: "PAYE",
  PARTIELLEMENT_REMBOURSE: "PARTIELLEMENT_REMBOURSE",
  REMBOURSE: "REMBOURSE",
};

/** Met à jour paymentStatus / paidAt des devis VALIDE ou ANNULE d'après leur paiement (objet QUOTE). */
export function refreshQuotePayments(d: MockDbData): void {
  const payments = ((d as MockDbData & { payments?: PaymentDTO[] }).payments ?? []).filter(
    (p) => p.purpose === "QUOTE",
  );
  for (const q of quotesOf(d)) {
    if (q.status !== "VALIDE" && q.status !== "ANNULE") continue;
    const forQuote = payments.filter((p) => p.objectReference === q.id);
    const p = forQuote.find((x) => PAYMENT_TO_QUOTE[x.status]) ?? forQuote[0];
    const status = p ? PAYMENT_TO_QUOTE[p.status] : undefined;
    // Un devis déjà marqué réglé (données de démo, ou paiement archivé) ne redevient jamais « à régler ».
    if (status) q.paymentStatus = status;
    else q.paymentStatus ??= "EN_ATTENTE";
    if (p?.confirmedAt && status) q.paidAt = p.confirmedAt;
  }
}

/* ---------------- Partenaire apporteur ---------------- */

/** Fiche partenaire VALIDE (et non anonymisée) correspondant au code, sinon undefined (code ignoré sans erreur). */
export function activePartner(d: MockDbData, code: string): MockPartner | undefined {
  const up = code.trim().toUpperCase();
  return d.partners.find((p) => p.id === up && p.status === "VALIDE" && !p.anonymizedAt);
}

/** DevisAccepte : un devis apporté par un partenaire VALIDE ouvre son projet EN_COURS (commission du barème). */
export function onQuoteAccepted(d: MockDbData, q: StoredQuote): void {
  if (!q.partnerCode || !activePartner(d, q.partnerCode)) return;
  const live = d.partnerProjects.some((p) => p.devisId === q.id && p.status !== "ANNULE");
  if (live) return;
  const amount = q.proposalAmountFCFA || q.budgetFCFA || 0;
  if (amount <= 0) return;
  d.partnerProjects.unshift({
    id: nextNumber(
      "PPRJ",
      d.partnerProjects.map((p) => p.id),
    ),
    partnerId: q.partnerCode,
    title: q.serviceTitle,
    clientName: q.userName,
    amountFCFA: amount,
    // Taux du barème partenaire en vigueur, figé dans le projet.
    commissionFCFA: currentPartnerCommission(d, amount).amount,
    status: "EN_COURS",
    devisId: q.id,
    createdAt: new Date().toISOString(),
  });
}

/* ---------------- Annulation d'un devis accepté ---------------- */

const NOT_STARTED: MockMission["status"][] = ["NOUVELLE", "ACCEPTEE"];

/** DevisAnnule : missions non commencées annulées, projet partenaire EN_COURS annulé. Renvoie le nombre de missions. */
export function onQuoteCancelled(d: MockDbData, q: StoredQuote, reason: string, at: string): number {
  let missions = 0;
  for (const m of d.missions) {
    if (m.devisId !== q.id || !NOT_STARTED.includes(m.status)) continue;
    Object.assign(m, { status: "ANNULEE", cancelledAt: at, cancelReason: `Devis ${q.id} annulé : ${reason}` });
    missions++;
  }
  for (const p of d.partnerProjects) {
    if (p.devisId === q.id && p.status === "EN_COURS") Object.assign(p, { status: "ANNULE", cancelledAt: at });
  }
  return missions;
}
