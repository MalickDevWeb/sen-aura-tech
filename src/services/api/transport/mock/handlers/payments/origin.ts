/**
 * Faux serveur — PAIEMENTS : lien avec les contextes d'origine (commandes, inscriptions Academy, abonnements : voir
 * origin-subscriptions.ts).
 *
 * Le backend crée le « paiement attendu » à la réception de CommandePassee / InscriptionDemandee et sert l'objet à la
 * réception de PaiementConfirme. Ici, la même chose est faite à la lecture : chaque commande et chaque inscription
 * payante a son paiement (créé au besoin), et les décisions prises dans les anciens écrans (commande marquée payée,
 * inscription validée, commande annulée) sont reportées sur le paiement.
 */
import { paymentLifecycle } from "@/domains/commerce";
import { commit, type MockEnrollment, type MockOrder } from "../../db";
import { nextPaymentReference, type PaymentsDb, type StoredPayment } from "./state";
import { serveSubscription, syncSubscriptionPayments } from "./origin-subscriptions";
import { syncPrestationPayments } from "./origin-prestations";

type OrderExtra = MockOrder & { customerPhone?: string; updatedAt?: string };

const now = () => new Date().toISOString();
const isOperator = (m: unknown): m is "wave" | "orange_money" => m === "wave" || m === "orange_money";

function newPayment(
  d: PaymentsDb,
  base: Omit<
    StoredPayment,
    "id" | "reference" | "refunds" | "initiations" | "refundedFCFA" | "refundRequired" | "updatedAt"
  >,
): StoredPayment {
  const p: StoredPayment = {
    ...base,
    id: `pay-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`,
    reference: nextPaymentReference(d, base.createdAt),
    refundedFCFA: 0,
    refundRequired: false,
    refunds: [],
    initiations: [],
    updatedAt: base.createdAt,
  };
  d.payments.push(p);
  return p;
}

const enrollmentPrice = (d: PaymentsDb, e: MockEnrollment) =>
  Number(d.courses.find((c) => c.id === e.courseId)?.priceFCFA) || 0;

/** Paiement attendu d'une commande (créé s'il manque). */
function ensureOrderPayment(d: PaymentsDb, o: OrderExtra): StoredPayment | undefined {
  const existing = d.payments.find((p) => p.purpose === "ORDER" && p.objectReference === o.id);
  if (existing || !(o.totalFCFA > 0)) return existing;
  return newPayment(d, {
    purpose: "ORDER",
    objectReference: o.id,
    ...(o.userId ? { payerId: o.userId } : {}),
    payerName: o.userName || "Client",
    ...(o.customerPhone ? { payerPhone: o.customerPhone } : {}),
    amountFCFA: o.totalFCFA,
    ...(isOperator(o.paymentMethod) ? { method: o.paymentMethod } : {}),
    status: "EN_ATTENTE",
    createdAt: o.createdAt || now(),
  });
}

function ensureEnrollmentPayment(d: PaymentsDb, e: MockEnrollment): StoredPayment | undefined {
  const existing = d.payments.find((p) => p.purpose === "COURSE" && p.objectReference === e.id);
  const price = enrollmentPrice(d, e);
  if (existing || price <= 0 || e.paymentStatus === "GRATUIT") return existing;
  const user = e.userId ? d.users.find((u) => u.id === e.userId) : undefined;
  return newPayment(d, {
    purpose: "COURSE",
    objectReference: e.id,
    ...(e.userId ? { payerId: e.userId } : {}),
    payerName: e.studentName || user?.fullName || "Apprenant",
    ...(user?.phone ? { payerPhone: user.phone } : {}),
    amountFCFA: price,
    status: "EN_ATTENTE",
    createdAt: e.createdAt || now(),
  });
}

/** Décision constatée par le contexte d'origine → reportée sur le paiement (sans effet en retour). */
function confirmFromOrigin(p: StoredPayment, channel: "ADMIN" | "CONTEXTE_ORIGINE", at?: string) {
  if (p.status !== "EN_ATTENTE" && p.status !== "ECHOUE") return false;
  Object.assign(p, { status: "CONFIRME", confirmedBy: channel, confirmedAt: at || now(), updatedAt: now() });
  return true;
}

function cancelFromOrigin(p: StoredPayment): boolean {
  if (p.status === "EN_ATTENTE" || p.status === "ECHOUE") {
    Object.assign(p, { status: "ANNULE", updatedAt: now() });
    return true;
  }
  if (p.status === "CONFIRME" && !p.refundRequired) {
    Object.assign(p, { refundRequired: true, updatedAt: now() });
    return true;
  }
  return false;
}

/** Met la projection à jour (paiements attendus + décisions des contextes d'origine). */
export function syncWithOrigins(d: PaymentsDb): void {
  let changed = false;
  const before = d.payments.length;
  for (const o of d.orders as OrderExtra[]) {
    const p = ensureOrderPayment(d, o);
    if (!p) continue;
    if (o.paymentStatus === "SUCCES") changed = confirmFromOrigin(p, "ADMIN", o.updatedAt) || changed;
    if (o.status === "ANNULEE") changed = cancelFromOrigin(p) || changed;
  }
  const enrollmentIds = new Set(d.enrollments.map((e) => e.id));
  for (const e of d.enrollments) {
    const p = ensureEnrollmentPayment(d, e);
    // Statut absent = inscription antérieure aux paiements, considérée payée (comme l'espace Academy).
    if (p && (e.paymentStatus ?? "PAYE") === "PAYE") changed = confirmFromOrigin(p, "CONTEXTE_ORIGINE") || changed;
  }
  // Inscription refusée par l'admin Academy (supprimée) → paiement annulé.
  for (const p of d.payments)
    if (p.purpose === "COURSE" && !enrollmentIds.has(p.objectReference)) changed = cancelFromOrigin(p) || changed;
  changed = syncSubscriptionPayments(d, (base) => newPayment(d, base), cancelFromOrigin) || changed;
  changed =
    syncPrestationPayments(
      d,
      (base) => newPayment(d, base),
      cancelFromOrigin,
      (p, at) => confirmFromOrigin(p, "CONTEXTE_ORIGINE", at),
    ) || changed;
  if (changed || d.payments.length !== before) commit();
}

/** PaiementConfirme → l'objet est servi (commande payée, inscription active). */
export function serveOrigin(d: PaymentsDb, p: StoredPayment): void {
  if (p.purpose === "ORDER") {
    const o = d.orders.find((x) => x.id === p.objectReference) as OrderExtra | undefined;
    if (o && paymentLifecycle.can(o.paymentStatus as never, "SUCCES" as never)) {
      o.paymentStatus = "SUCCES";
      o.updatedAt = now();
    }
  }
  if (p.purpose === "COURSE") {
    const e = d.enrollments.find((x) => x.id === p.objectReference);
    if (e && e.paymentStatus !== "PAYE") e.paymentStatus = "PAYE";
  }
  if (p.purpose === "SUBSCRIPTION") serveSubscription(d, p);
}

/** PaiementEchoue → la commande passe « paiement en échec » (nouvel essai possible). */
export function failOrigin(d: PaymentsDb, p: StoredPayment): void {
  if (p.purpose !== "ORDER") return;
  const o = d.orders.find((x) => x.id === p.objectReference) as OrderExtra | undefined;
  if (o && paymentLifecycle.can(o.paymentStatus as never, "ECHEC" as never)) {
    o.paymentStatus = "ECHEC";
    o.updatedAt = now();
  }
}

/** Nouvel essai après un échec → la commande repasse « en attente de paiement ». */
export function retryOrigin(d: PaymentsDb, p: StoredPayment): void {
  if (p.purpose !== "ORDER") return;
  const o = d.orders.find((x) => x.id === p.objectReference) as OrderExtra | undefined;
  if (o && o.paymentStatus === "ECHEC") o.paymentStatus = "EN_ATTENTE";
}
