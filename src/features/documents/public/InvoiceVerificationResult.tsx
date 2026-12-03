import React from "react";
import { BadgeCheck, ShieldAlert, ShieldX } from "lucide-react";
import type { InvoiceVerificationDTO } from "@/services/api/contract/domains/documents";
import { Badge, PriceDisplay, type BadgeTone } from "@/shared/ui";
import { formatDate } from "@/shared/utils/format";

export const PAYMENT_STATUS: Record<InvoiceVerificationDTO["paymentStatus"], { tone: BadgeTone; label: string }> = {
  PAYEE: { tone: "success", label: "Payée" },
  EN_ATTENTE: { tone: "warning", label: "En attente de paiement" },
  ANNULEE: { tone: "danger", label: "Annulée" },
};

/** Facture enregistrée : numéro, date, montant, statut, émetteur et client abrégé (rien de personnel au-delà). */
export const VerifiedInvoiceCard: React.FC<{ v: InvoiceVerificationDTO }> = ({ v }) => {
  const status = PAYMENT_STATUS[v.paymentStatus];
  const rows: [string, React.ReactNode][] = [
    ["Numéro", <span className="font-mono font-bold">{v.invoiceNumber}</span>],
    ["Date d'émission", formatDate(v.issueDate) || "—"],
    ["Montant TTC", <PriceDisplay amountFcfa={v.totalFCFA} />],
    ["Statut du paiement", <Badge tone={status.tone}>{status.label}</Badge>],
    ["Émise par", v.sellerName],
    ["Client", v.clientName],
  ];
  return (
    <div
      className={`overflow-hidden rounded-[20px] border bg-surface shadow-card ${v.valid ? "border-success-500/40" : "border-danger-500/40"}`}
    >
      <div
        className={`flex items-center gap-2.5 px-5 py-3 text-[14px] font-bold ${v.valid ? "bg-navy-900 text-on-strong" : "bg-danger-500/10 text-navy-900"}`}
      >
        {v.valid ? (
          <BadgeCheck className="h-5 w-5 text-gold-500" aria-hidden="true" />
        ) : (
          <ShieldX className="h-5 w-5 text-danger-500" aria-hidden="true" />
        )}
        {v.valid ? "Facture authentique émise par SEN AURA TECH" : "Facture authentique mais annulée : elle n'est plus valable"}
      </div>
      <dl className="grid gap-x-6 gap-y-3 p-5 sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-[12.5px] font-semibold uppercase tracking-wide text-ink-500">{label}</dt>
            <dd className="mt-0.5 text-[15px] text-navy-900">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="border-t border-ink-100 px-5 py-3 text-[13px] text-ink-600">
        Comparez ces informations avec le document reçu : un montant, une date ou un numéro différent signale un faux.
      </p>
    </div>
  );
};

/** Facture inconnue ou vérification impossible. */
export const InvoiceNotFound: React.FC<{ title: string; message: string }> = ({ title, message }) => (
  <div role="alert" className="flex items-start gap-3 rounded-[20px] border border-danger-500/40 bg-danger-500/10 p-5">
    <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-danger-500" aria-hidden="true" />
    <div>
      <p className="text-[16px] font-bold text-navy-900">{title}</p>
      <p className="mt-1 text-[14px] text-ink-700">{message}</p>
    </div>
  </div>
);
