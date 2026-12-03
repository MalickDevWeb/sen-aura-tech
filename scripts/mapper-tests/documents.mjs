/** Documents v1 (mappers/documents.ts) : réponse type Rust/Postgres et réponses du faux serveur. */
import { call, check, jiti, keeps, login } from "./_harness.mjs";

const m = await jiti.import("@/services/api/mappers/documents.ts");

const rustDoc = {
  id: "c1f0",
  document_type: "INVOICE",
  document_id: "FAC-2026-0007",
  url: null,
  status: "disponible",
  created_at: "2026-11-21T10:00:00Z",
  total_fcfa: "125000",
  payment_status: "payee",
};
const doc = m.toMyDocument(rustDoc);
check(doc.documentType === "invoice" && doc.status === "DISPONIBLE", "valeurs fermées : casse corrigée");
check(doc.totalFCFA === 125000 && doc.paymentStatus === "PAYEE", "montant en texte → nombre ; statut de paiement lu");
check(doc.url === undefined && doc.label === undefined, "url null → absente");
check(
  m.toMyDocument({ id: "x", status: "PRET" }).status === "A_GENERER",
  "statut inconnu → A_GENERER (jamais « disponible »)",
);
check(
  m.toMyDocument({ id: "x", payment_status: "REMBOURSEE" }).paymentStatus === undefined,
  "statut de paiement inconnu → absent",
);

const rustVerif = {
  valid: "true",
  invoice_number: "FAC-2026-0007",
  issue_date: "2026-11-21",
  payment_status: "en_attente",
  total_fcfa: 59000,
  seller_name: "SEN AURA TECH SARL",
  client_name: "A. Ndiaye",
};
const v = m.toInvoiceVerification(rustVerif);
check(
  v.valid === true && v.paymentStatus === "EN_ATTENTE" && v.issueDate === "2026-11-21",
  "vérification : champs snake_case lus",
);
check(
  m.toInvoiceVerification({ invoice_number: "FAC-2026-0001" }).valid === false,
  "valid absent → false (jamais « authentique » par défaut)",
);

await login("771000001", "1111");
const list = await call("GET", "/api/v1/documents/documents");
const first = list.data?.documents?.[0];
if (first) keeps(first, m.toMyDocument(first), "mes documents (faux serveur)");
const numero = list.data?.documents?.find((d) => d.documentType === "invoice")?.documentId;
const verif = await call("GET", `/api/v1/documents/factures/${numero}/verification`);
check(verif.ok, "vérification d'une facture du faux serveur", verif.error);
if (verif.ok)
  keeps(verif.data.verification, m.toInvoiceVerification(verif.data.verification), "vérification (faux serveur)");
