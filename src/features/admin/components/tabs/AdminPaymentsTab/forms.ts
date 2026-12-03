/** Paiements (admin) : champs des fenêtres de décision (validés par les schémas du contrat). */
import type { AdminField } from "../../AdminFormDialog";

export const CONFIRM_FIELDS: AdminField[] = [
  {
    name: "operatorReference",
    label: "Référence de la transaction",
    placeholder: "Ex. WAVE-8F3K2L",
    hint: "Facultatif ; unique (relevé Wave / Orange Money)",
  },
  { name: "note", label: "Note interne", type: "textarea", hint: "Facultatif, 1 000 caractères maximum" },
];

export const FAIL_FIELDS: AdminField[] = [
  {
    name: "reason",
    label: "Motif",
    type: "textarea",
    placeholder: "Ex. aucun versement reçu sous 48 h",
    hint: "Le client peut réessayer",
  },
];

export const REFUND_FIELDS: AdminField[] = [
  { name: "amountFCFA", label: "Montant remboursé (FCFA)", type: "number", required: true, min: 1 },
  {
    name: "operatorReference",
    label: "Référence du remboursement",
    required: true,
    placeholder: "Ex. WAVE-RBT-0042",
    hint: "Obligatoire : remboursement fait chez l'opérateur",
  },
  { name: "reason", label: "Motif", type: "textarea", required: true, hint: "5 à 1 000 caractères" },
];

export const PAYOUT_FIELDS: AdminField[] = [
  {
    name: "decision",
    label: "Décision",
    type: "select",
    options: [
      { value: "PAYE", label: "Versement effectué" },
      { value: "REJETE", label: "Rejeter la demande" },
    ],
  },
  {
    name: "transactionRef",
    label: "Référence de la transaction",
    placeholder: "Ex. WAVE-VRS-0193",
    hint: "Obligatoire si le versement est effectué",
  },
  {
    name: "notes",
    label: "Note ou motif du rejet",
    type: "textarea",
    hint: "Obligatoire en cas de rejet (5 caractères minimum)",
  },
];
