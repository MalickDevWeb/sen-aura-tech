/** Paiements (mappers/payments.ts) : réponse type Rust/Postgres et réponses du faux serveur. */
import { call, check, jiti, keeps, login } from "./_harness.mjs";

const m = await jiti.import("@/services/api/mappers/payments.ts");

const rust = {
  id: "0f8c2a",
  reference: "PAY-2026-0042",
  purpose: "order",
  object_reference: "CMD-2026-0007",
  payer_id: "usr-1",
  payer_name: "Awa Ndiaye",
  payer_phone: "+221 77 100 00 01",
  amount_fcfa: "25000",
  method: "OM",
  status: "confirme",
  operator_reference: "OM-123456",
  confirmed_by: "operateur",
  confirmed_at: "2026-11-30T10:00:00Z",
  refunded_fcfa: 0,
  refund_required: "false",
  refunds: [
    {
      id: "r1",
      amount_fcfa: "1000",
      reason: "Geste",
      operator_reference: "OM-R-1",
      refunded_by: "Admin",
      refunded_at: "2026-12-01T09:00:00Z",
    },
  ],
  created_at: "2026-11-30T09:00:00Z",
  updated_at: "2026-11-30T10:00:00Z",
};
const p = m.toPayment(rust);
check(
  p.purpose === "ORDER" && p.status === "CONFIRME" && p.confirmedBy === "OPERATEUR",
  "valeurs fermées : casse corrigée",
);
check(p.method === "orange_money" && p.amountFCFA === 25000, "« OM » → orange_money, montant en texte → nombre");
check(p.refunds[0].amountFCFA === 1000 && p.refundRequired === false, "remboursements et booléens lus");
check(
  m.toPayment({ id: "x", status: "PAYE_PEUT_ETRE" }).status === "EN_ATTENTE",
  "statut inconnu → EN_ATTENTE (jamais confirmé)",
);
check(
  m.toPaymentStart({ mode: "popup", url: "https://x" }).mode === "manual",
  "mode d'étape inconnu → manual (pas de redirection)",
);
const methods = m.knownOperators([
  m.toPaymentMethodPublic({ operator: "WAVE", mode: "automatique" }),
  m.toPaymentMethodPublic({ operator: "paypal" }),
]);
check(
  methods.length === 1 && methods[0].operator === "wave" && methods[0].mode === "AUTOMATIQUE",
  "opérateur inconnu écarté",
);
check(
  m.toPaymentMethodAdmin({ operator: "wave", keys_configured: "true" }).keysConfigured === true,
  "keys_configured lu",
);
check(
  m.toPayout({ origin: "academy", method: "orange_money", status: "x" }).status === "EN_ATTENTE",
  "reversement : statut inconnu → EN_ATTENTE",
);
check(
  m.toPayout({ id: "r", number: "RET-2026-0001", origin: "ACADEMY" }).number === "RET-2026-0001" &&
    m.toPayout({ id: "r", origin: "ACADEMY" }).number === undefined,
  "reversement : numéro RET-… lu (facultatif)",
);

// Faux serveur : aucune valeur perdue au mappage
await login("771000009", "9999");
const list = await call("GET", "/api/v1/paiements/admin/paiements?status=ALL");
const raw = list.data?.payments?.[0];
if (raw) keeps(raw, m.toPayment(raw), "paiement du faux serveur");
const adm = await call("GET", "/api/v1/paiements/admin/moyens");
if (adm.data?.methods?.[0]) keeps(adm.data.methods[0], m.toPaymentMethodAdmin(adm.data.methods[0]), "moyen (admin)");
const rev = await call("GET", "/api/v1/paiements/admin/reversements?status=ALL");
if (rev.data?.payouts?.[0]) keeps(rev.data.payouts[0], m.toPayout(rev.data.payouts[0]), "reversement");
