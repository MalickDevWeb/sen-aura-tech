/**
 * Contrat API — contexte DOCUMENTS (routes v1 du backend Rust, api/contracts/v1/documents.yaml) :
 * mes documents (factures, PDF archivés, certificats), détail d'une facture et vérification publique d'une facture
 * (cible du QR code / lien `verificationUrl` imprimé sur chaque facture).
 *
 * Les schémas zod ci-dessous sont LA règle de validation des écrans ; le backend applique les mêmes règles.
 */
import type { EndpointSpec } from "../endpoints";
import type { InvoiceDocumentDTO } from "./quotes";
import { longText, oneOf, z } from "@/shared/validation";
import { CANCEL_REASON_REQUIRED } from "./cancel-reason";

const OWNER = "a-devis-contact-communaute-partenaires-documents-ia" as const;
const E401 = { status: 401, when: "Pas de session valide" };
const E404_FACTURE = { status: 404, when: "Facture introuvable (ou d'un autre compte : pas de distinction)" };

/* ---------------- Données ---------------- */

export const MY_DOCUMENT_TYPES = ["certificate", "invoice", "quote"] as const;
export type MyDocumentType = (typeof MY_DOCUMENT_TYPES)[number];
export const MY_DOCUMENT_STATUSES = ["A_GENERER", "DISPONIBLE", "ECHEC"] as const;
export type MyDocumentStatus = (typeof MY_DOCUMENT_STATUSES)[number];
export type InvoicePaymentStatus = InvoiceDocumentDTO["paymentStatus"];

/** Document de l'espace du compte (DocumentDto). */
export interface MyDocumentDTO {
  id: string;
  documentType: MyDocumentType;
  /** Numéro du document (FAC-AAAA-NNNN, SAT-CERT-…, DEV-…) */
  documentId: string;
  /** PDF archivé ; absent tant que le PDF n'est pas généré (la facture se recompose depuis ses données) */
  url?: string;
  status: MyDocumentStatus;
  createdAt: string;
  /** Intitulé lisible (« Commande CMD-2026-0001 », nom de la formation…) */
  label?: string;
  /** Factures : montant TTC et statut du paiement */
  totalFCFA?: number;
  paymentStatus?: InvoicePaymentStatus;
  /** Factures : objet facturé (numéro de commande CMD-…, ou référence libre) — retrouver la facture d'une commande */
  sourceId?: string;
}

/** Résultat public de la vérification d'une facture (VerificationFactureDto) : rien de personnel au-delà. */
export interface InvoiceVerificationDTO {
  valid: boolean;
  invoiceNumber: string;
  issueDate: string;
  paymentStatus: InvoicePaymentStatus;
  totalFCFA: number;
  sellerName: string;
  /** Nom abrégé (« A. Ndiaye ») */
  clientName: string;
}

/* ---------------- Validation ---------------- */

/** Numéro de facture : FAC-AAAA-NNNN (casse ignorée). */
export const invoiceNumberSchema = z
  .string({ message: "Le numéro de facture est obligatoire." })
  .trim()
  .toUpperCase()
  .regex(/^FAC-\d{4}-\d{4,6}$/, "Numéro de facture invalide (format FAC-AAAA-NNNN).");

export const invoiceLookupSchema = z.object({ numero: invoiceNumberSchema });

/** POST /api/v1/documents/factures/:numero/annulation (ADMIN) : motif de 5 à 500 caractères, HTML refusé. */
export const invoiceCancelSchema = z.object({
  reason: z.preprocess(
    (v) => (v == null ? "" : v),
    longText("Le motif", { min: 0, max: 500, required: false }).refine((v) => v.length >= 5, CANCEL_REASON_REQUIRED),
  ),
});
export type InvoiceCancelInput = z.input<typeof invoiceCancelSchema>;
export const INVOICE_PAID_CANCEL = "Cette facture est payée : elle ne s'annule que par un remboursement intégral.";

/** GET /api/v1/documents/documents?type= */
export const myDocumentsQuerySchema = z.object({
  type: oneOf(MY_DOCUMENT_TYPES, "Le type de document").optional(),
});

/* ---------------- Routes ---------------- */

const spec = (e: Omit<EndpointSpec, "status" | "owner">): EndpointSpec => ({ ...e, status: "done", owner: OWNER });

export const DOCUMENTS_ENDPOINTS: EndpointSpec[] = [
  spec({
    id: "nouveau.documents.mesDocuments",
    method: "GET",
    path: "/api/v1/documents/documents",
    auth: "user",
    request: "?type= certificate | invoice | quote (facultatif)",
    response:
      "{ count, documents: MyDocumentDTO[] } — factures émises, PDF archivés, certificats ; plus récents d'abord ; ADMIN : tous",
    errors: [{ status: 400, when: "Type inconnu : `{ error, fieldErrors }`" }, E401],
    notes:
      "Chaque facture porte `sourceId` (objet facturé : numéro de commande CMD-… ou référence libre) : « Mes commandes » y retrouve " +
      "la facture officielle d'une commande. Une commande n'a de facture qu'une fois payée (CommandePayee). " +
      "Écart signalé : `sourceId` n'est pas encore dans le DocumentDto du contrat v1.",
  }),
  spec({
    id: "nouveau.documents.factureLire",
    method: "GET",
    path: "/api/v1/documents/factures/:numero",
    auth: "user",
    response: "{ invoice: InvoiceDocumentDTO } — reprise de la facture enregistrée, sans la régénérer",
    errors: [E401, E404_FACTURE],
    notes: "Propriétaire de la facture ou ADMIN.",
  }),
  spec({
    id: "nouveau.documents.factureAnnuler",
    method: "POST",
    path: "/api/v1/documents/factures/:numero/annulation",
    auth: ["ADMIN"],
    request: "invoiceCancelSchema { reason 5–500 }",
    response: "{ invoice: InvoiceDocumentDTO } — EN_ATTENTE → ANNULEE ; déjà ANNULEE : même réponse",
    errors: [
      { status: 400, when: "Motif absent ou trop court → { error, fieldErrors: { reason } }" },
      E401,
      { status: 403, when: "Rôle autre qu'ADMIN ou jeton « Voir comme »" },
      { status: 404, when: "Facture introuvable" },
      { status: 409, when: INVOICE_PAID_CANCEL },
    ],
    notes:
      "Facture libre jamais payée (émise par erreur) : numéro conservé, rien n'est effacé ; le paiement attendu FACTURE " +
      "est annulé (FactureAnnulee) ; la vérification publique la montre « annulée » (valid = false). Journalisé INVOICE_CANCELLED.",
  }),
  spec({
    id: "nouveau.documents.factureVerifier",
    method: "GET",
    path: "/api/v1/documents/factures/:numero/verification",
    auth: "public",
    response:
      "{ verification: InvoiceVerificationDTO } — numéro, date, montant, statut, vendeur, client abrégé (ni téléphone, ni e-mail, ni adresse)",
    errors: [
      { status: 404, when: "Numéro inconnu ou mal formé" },
      { status: 429, when: "Trop de vérifications depuis la même adresse" },
    ],
    notes: "Cible du lien imprimé sur la facture : /factures/<numéro>/verification.",
  }),
];
