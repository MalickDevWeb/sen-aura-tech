/**
 * Faux serveur — PAIEMENTS : lien avec les contextes DEVIS (objet QUOTE) et PRESTATIONS (objet SERVICE).
 *
 * Le backend crée le paiement attendu à la réception de DevisAccepte (montant de la proposition) et de
 * PrestationTerminee quand la mission porte un prix client ≥ 1 (montant_a_encaisser). DevisAnnule annule le paiement
 * encore attendu ; s'il est déjà confirmé, il passe « remboursement requis » (remboursement fait par l'admin).
 * Un contact externe (« ext-… ») n'a pas de compte : il règle avec l'admin, pas en ligne.
 */
import type { QuoteDTO } from "../../../../contract/domains/quotes";
import type { PaymentsDb, StoredPayment } from "./state";

type NewExpected = Omit<
  StoredPayment,
  "id" | "reference" | "refunds" | "initiations" | "refundedFCFA" | "refundRequired" | "updatedAt"
>;

const hasPayment = (d: PaymentsDb, purpose: "QUOTE" | "SERVICE", ref: string) =>
  d.payments.some((p) => p.purpose === purpose && p.objectReference === ref);

const accountOf = (d: PaymentsDb, userId: string) =>
  userId.startsWith("ext-") ? undefined : d.users.find((u) => u.id === userId);

/** Paiements attendus des devis acceptés et des missions terminées à encaisser ; devis annulé → paiement annulé. */
export function syncPrestationPayments(
  d: PaymentsDb,
  create: (base: NewExpected) => StoredPayment,
  cancel: (p: StoredPayment) => boolean,
  confirm: (p: StoredPayment, at?: string) => boolean,
): boolean {
  let changed = false;
  for (const q of d.quotes as QuoteDTO[]) {
    if (q.status !== "VALIDE" || !((q.proposalAmountFCFA ?? 0) > 0) || hasPayment(d, "QUOTE", q.id)) continue;
    const user = accountOf(d, q.userId);
    const p = create({
      purpose: "QUOTE",
      objectReference: q.id,
      ...(user ? { payerId: user.id } : {}),
      payerName: q.userName || user?.fullName || "Client",
      ...(q.userPhone ? { payerPhone: q.userPhone } : {}),
      amountFCFA: q.proposalAmountFCFA!,
      status: "EN_ATTENTE",
      createdAt: q.decidedAt || q.updatedAt || q.createdAt,
    });
    // Données de démo déjà réglées : le paiement est confirmé d'emblée (jamais demandé deux fois).
    if (q.paymentStatus === "PAYE") confirm(p, q.paidAt);
    changed = true;
  }
  for (const m of d.missions) {
    const price = m.clientPriceFCFA ?? 0;
    if (m.status !== "TERMINEE" || price < 1 || m.devisId || hasPayment(d, "SERVICE", m.id)) continue;
    const user = accountOf(d, m.clientId);
    create({
      purpose: "SERVICE",
      objectReference: m.id,
      ...(user ? { payerId: user.id } : {}),
      payerName: m.clientName,
      payerPhone: m.clientPhone,
      amountFCFA: price,
      status: "EN_ATTENTE",
      createdAt: m.completedAt || m.createdAt,
    });
    changed = true;
  }
  const cancelled = new Set((d.quotes as QuoteDTO[]).filter((q) => q.status === "ANNULE").map((q) => q.id));
  for (const p of d.payments)
    if (p.purpose === "QUOTE" && cancelled.has(p.objectReference)) changed = cancel(p) || changed;
  return changed;
}
