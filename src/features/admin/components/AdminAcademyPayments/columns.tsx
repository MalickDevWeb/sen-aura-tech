/** Academy (admin) : libellés, champs du refus de retrait et colonnes des deux tableaux. */
import React from "react";
import type { AdminEnrollmentDTO, AdminTrainerPayoutDTO } from "@/services/api/contract/domains/admin";
import { formatCurrency } from "@/config/constants";
import type { DataTableColumn } from "@/shared/ui";
import { timeAgo } from "@/shared/utils/format";
import type { AdminField } from "../AdminFormDialog";

export const METHOD_LABELS: Record<string, string> = {
  WAVE: "Wave",
  ORANGE_MONEY: "Orange Money",
  VIREMENT: "Virement",
};
/** « Marquer payé » : le versement est fait chez l'opérateur, sa référence est obligatoire (unique). */
export const PAY_FIELDS: AdminField[] = [
  { name: "decision", label: "Décision", type: "select", options: [{ value: "PAYE", label: "Versement effectué" }] },
  {
    name: "transactionRef",
    label: "Référence de la transaction",
    required: true,
    placeholder: "Ex. WAVE-VRS-0193",
    hint: "Obligatoire : référence du versement Wave / Orange Money ou du virement (unique)",
  },
  { name: "note", label: "Note (facultatif)", hint: "200 caractères maximum" },
];

export const REJECT_FIELDS: AdminField[] = [
  { name: "decision", label: "Décision", type: "select", options: [{ value: "REJETE", label: "Refuser le retrait" }] },
  {
    name: "note",
    label: "Motif (communiqué au formateur)",
    required: true,
    placeholder: "Ex. numéro Wave incorrect",
    hint: "Obligatoire, 5 à 200 caractères",
  },
];

export const enrollmentColumns = (currency: "FCFA" | "EUR"): DataTableColumn<AdminEnrollmentDTO>[] => [
  {
    key: "student",
    header: "Apprenant",
    primary: true,
    render: (e) => (
      <span className="block min-w-0">
        <span className="block truncate font-semibold text-navy-900">{e.studentName}</span>
        <span className="block truncate text-[12.5px] text-ink-600">{e.phone || "Sans compte"}</span>
      </span>
    ),
  },
  { key: "course", header: "Formation", render: (e) => <span className="line-clamp-2">{e.courseTitle}</span> },
  { key: "trainer", header: "Formateur", render: (e) => e.trainerName || "—" },
  {
    key: "amount",
    header: "Montant",
    className: "whitespace-nowrap",
    render: (e) => <span className="font-semibold">{formatCurrency(e.amountFCFA, currency)}</span>,
  },
  { key: "date", header: "Inscription", render: (e) => timeAgo(e.createdAt) || "—" },
];

export const payoutColumns = (currency: "FCFA" | "EUR"): DataTableColumn<AdminTrainerPayoutDTO>[] => [
  {
    key: "trainer",
    header: "Formateur",
    primary: true,
    render: (p) => (
      <span className="block min-w-0">
        <span className="block truncate font-semibold text-navy-900">{p.trainerName || p.trainerId}</span>
        <span className="block truncate text-[12.5px] text-ink-600">
          {METHOD_LABELS[p.method] ?? p.method} · {p.phone}
        </span>
      </span>
    ),
  },
  {
    key: "amount",
    header: "Montant",
    className: "whitespace-nowrap",
    render: (p) => <span className="font-semibold">{formatCurrency(p.amountFCFA, currency)}</span>,
  },
  { key: "date", header: "Demande", render: (p) => timeAgo(p.requestedAt) || "—" },
];
