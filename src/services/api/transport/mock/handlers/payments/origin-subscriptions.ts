/**
 * Faux serveur — PAIEMENTS : lien avec le contexte ABONNEMENTS (objet SUBSCRIPTION).
 *
 * Le backend crée le paiement attendu à la réception de AbonnementDemande (demande d'activation ou renouvellement
 * payant) ; une demande d'essai (prix 0) n'en a pas. PaiementConfirme → l'abonnement passe ACTIVE (activer_par_paiement) :
 * la période commence à l'échéance de l'abonnement en cours du même profil si elle est future, sinon maintenant.
 * La validation du PROFIL reste une décision de l'admin (un profil PENDING ne s'ouvre pas sur un simple paiement).
 */
import type { MockProfileRow, MockSubscriptionRow } from "../../db";
import type { PaymentsDb, StoredPayment } from "./state";

type NewExpected = Omit<
  StoredPayment,
  "id" | "reference" | "refunds" | "initiations" | "refundedFCFA" | "refundRequired" | "updatedAt"
>;

function findSubscription(d: PaymentsDb, id: string): { row: MockProfileRow; sub: MockSubscriptionRow } | undefined {
  for (const row of d.profiles) {
    const sub = row.subscriptions.find((s) => s.id === id);
    if (sub) return { row, sub };
  }
  return undefined;
}

/**
 * Paiement attendu pour chaque abonnement EN ATTENTE DE PAIEMENT payant ; une demande sortie de l'attente par une
 * autre voie (profil validé, suspendu, supprimé) annule le paiement encore en attente. Renvoie vrai si un paiement change.
 */
export function syncSubscriptionPayments(
  d: PaymentsDb,
  create: (base: NewExpected) => StoredPayment,
  cancel: (p: StoredPayment) => boolean,
): boolean {
  let changed = false;
  for (const row of d.profiles) {
    const user = d.users.find((u) => u.id === row.user_id);
    for (const s of row.subscriptions) {
      if (s.status !== "PENDING_PAYMENT" || !(s.price_fcfa > 0)) continue;
      if (d.payments.some((p) => p.purpose === "SUBSCRIPTION" && p.objectReference === s.id)) continue;
      create({
        purpose: "SUBSCRIPTION",
        objectReference: s.id,
        payerId: row.user_id,
        payerName: row.display_name || user?.fullName || "Titulaire",
        ...(user?.phone ? { payerPhone: user.phone } : {}),
        amountFCFA: s.price_fcfa,
        status: "EN_ATTENTE",
        createdAt: s.created_at,
      });
      changed = true;
    }
  }
  for (const p of d.payments) {
    if (p.purpose !== "SUBSCRIPTION" || (p.status !== "EN_ATTENTE" && p.status !== "ECHOUE")) continue;
    const found = findSubscription(d, p.objectReference);
    if (!found || found.sub.status !== "PENDING_PAYMENT") changed = cancel(p) || changed;
  }
  return changed;
}

/** Fin de période : début + 1 mois (MONTHLY) ou + 1 an (YEARLY) ; null pour un abonnement à vie. */
function periodEnd(start: Date, cycle: string): string | null {
  if (cycle === "LIFETIME") return null;
  const end = new Date(start);
  if (cycle === "YEARLY") end.setFullYear(end.getFullYear() + 1);
  else end.setMonth(end.getMonth() + 1);
  return end.toISOString();
}

/** PaiementConfirme (objet SUBSCRIPTION) → abonnement ACTIVE avec son échéance. */
export function serveSubscription(d: PaymentsDb, p: StoredPayment): void {
  const found = findSubscription(d, p.objectReference);
  if (!found || found.sub.status !== "PENDING_PAYMENT") return;
  const { row, sub } = found;
  const now = Date.now();
  const running = row.subscriptions
    .filter((s) => s !== sub && (s.status === "ACTIVE" || s.status === "TRIAL"))
    .map((s) => Date.parse((s.status === "TRIAL" ? s.trial_ends_at : s.expires_at) || ""))
    .filter((t) => Number.isFinite(t) && t > now);
  const start = new Date(running.length ? Math.max(...running) : now);
  sub.status = "ACTIVE";
  sub.expires_at = periodEnd(start, sub.billing_cycle);
  if (p.method) sub.payment_method = p.method === "wave" ? "WAVE" : "ORANGE_MONEY";
}
