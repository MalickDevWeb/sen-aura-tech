/**
 * Contrat API — contexte DOCUMENTS (routes v1 du backend Rust, api/contracts/v1/documents.yaml) :
 * mes documents (factures, PDF archivés, certificats), détail d'une facture et vérification publique d'une facture
 * (cible du QR code / lien `verificationUrl` imprimé sur chaque facture).
 *
 * Les schémas zod ci-dessous sont LA règle de validation : écrans ET faux serveur.
 */
import type { EndpointSpec } from "../endpoints";
import type { InvoiceDocumentDTO } from "./quotes";
import { oneOf, z } from "@/shared/validation";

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
