/**
 * Paiements Wave / Orange Money (contrat : contract/domains/payments.ts, routes v1 du futur paiements-service).
 * Réponses passées par ../mappers/payments.ts. L'en-tête Idempotency-Key est ajouté par le transport.
 */
import type { CancelReasonInput } from "../contract/domains/cancel-reason";
import type {
  DonationCreateInput,
  PaymentInitiateInput,
  PaymentMethodUpdateInput,
} from "../contract/domains/payments.schemas";
import { request } from "../transport";
import { f, mapped, shape } from "../mappers/core";
import {
  knownOperators,
  toPayment,
  toPaymentMethodAdmin,
  toPaymentMethodPublic,
  toPaymentStart,
  toPayout,
  toRefund,
} from "../mappers/payments";

const P = "/api/v1/paiements";
const enc = encodeURIComponent;

const onePayment = shape({ payment: f.obj(toPayment) });
const paymentList = shape({ count: f.num(), payments: f.list(toPayment) });
const donationStats = shape({
  totalFCFA: f.num(),
  projects: f.list(
    shape({
      projectSlug: f.str(),
      totalFCFA: f.num(),
    }),
  ),
});

export interface AdminPaymentsFilter {
  status?: string;
  purpose?: string;
  method?: string;
  refundRequired?: boolean;
}

export const paymentsApi = {
  /** Crée le don attendu ; le règlement passe ensuite par le flux partagé d'initiation. */
  createDonation(input: DonationCreateInput) {
    return mapped(request("POST", `${P}/dons`, { body: input }), shape({ payment: f.obj(toPayment) }));
  },
  /** Totaux publics nets des remboursements, sans données personnelles. */
  donationStats() {
    return mapped(request("GET", `${P}/dons/stats`, { slowRetry: true }), donationStats);
  },
  /** Moyens proposés au payeur (activés par l'admin), sans aucun secret. */
  async methods() {
    const res = await mapped(request("GET", `${P}/moyens`), shape({ methods: f.list(toPaymentMethodPublic) }));
    return res.ok && res.data ? { ...res, data: { methods: knownOperators(res.data.methods) } } : res;
  },
  /** Démarre (ou reprend) le paiement d'un objet : renvoie le paiement et l'étape suivante. */
  initiate(input: PaymentInitiateInput) {
    return mapped(
      request("POST", `${P}/paiements`, { body: input }),
      shape({ payment: f.obj(toPayment), next: f.obj(toPaymentStart) }),
    );
  },
  /** Statut à jour (page de retour) ; `phone` pour un payeur sans compte. */
  get(id: string, phone?: string) {
    return mapped(request("GET", `${P}/paiements/${enc(id)}`, { query: phone ? { phone } : undefined }), onePayment);
  },
  mine() {
    return mapped(request("GET", `${P}/paiements`), paymentList);
  },

  /* ---------------- Administration ---------------- */
  adminList(filter: AdminPaymentsFilter = {}) {
    const query = {
      status: filter.status || undefined,
      purpose: filter.purpose || undefined,
      method: filter.method || undefined,
      refundRequired: filter.refundRequired ? "true" : undefined,
    };
    return mapped(request("GET", `${P}/admin/paiements`, { query }), paymentList);
  },
  confirm(id: string, body: { operatorReference?: string; note?: string }) {
    return mapped(request("POST", `${P}/paiements/${enc(id)}/confirmation`, { body }), onePayment);
  },
  fail(id: string, body: { reason?: string }) {
    return mapped(request("POST", `${P}/paiements/${enc(id)}/echec`, { body }), onePayment);
  },
  /** Abandon d'un paiement resté sans suite (motif obligatoire). */
  cancel(id: string, body: CancelReasonInput) {
    return mapped(request("POST", `${P}/paiements/${enc(id)}/annulation`, { body }), onePayment);
  },
  refund(id: string, body: { amountFCFA: number; reason: string; operatorReference: string }) {
    return mapped(
      request("POST", `${P}/paiements/${enc(id)}/remboursements`, { body }),
      shape({ payment: f.obj(toPayment), refund: f.obj(toRefund) }),
    );
  },
  adminMethods() {
    return mapped(request("GET", `${P}/admin/moyens`), shape({ methods: f.list(toPaymentMethodAdmin) }));
  },
  updateMethod(operator: string, body: PaymentMethodUpdateInput) {
    return mapped(
      request("PUT", `${P}/admin/moyens/${enc(operator)}`, { body }),
      shape({ method: f.obj(toPaymentMethodAdmin) }),
    );
  },
  payouts(filter: { status?: string; origin?: string } = {}) {
    const query = { status: filter.status || undefined, origin: filter.origin || undefined };
    return mapped(
      request("GET", `${P}/admin/reversements`, { query }),
      shape({ count: f.num(), payouts: f.list(toPayout) }),
    );
  },
  decidePayout(id: string, body: { decision: "PAYE" | "REJETE"; transactionRef?: string; notes?: string }) {
    return mapped(
      request("POST", `${P}/admin/reversements/${enc(id)}/decision`, { body }),
      shape({ payout: f.obj(toPayout), message: f.str() }),
    );
  },
};
