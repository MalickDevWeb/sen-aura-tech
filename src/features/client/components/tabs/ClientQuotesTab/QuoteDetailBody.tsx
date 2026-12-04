import React from "react";
import { MessageCircle } from "lucide-react";
import type { QuoteRequestDTO } from "@/services/api/contract/types";
import { getActiveSystemConfig } from "@/config/system-config";
import { whatsappLink } from "@/services/notifications";
import { Badge, PriceDisplay, buttonClass, Notice } from "@/shared/ui";
import { formatDate } from "@/shared/utils/format";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import { QUOTE_STATUS_LABELS } from "@/domains/devis";
import { hasProposal } from "./helpers";
import { QuotePaymentBadge, QuotePaymentPanel } from "./QuotePayment";

/** Contenu du détail d'un devis : demande, proposition chiffrée et contact WhatsApp. */
export const QuoteDetailBody: React.FC<{ selected: QuoteRequestDTO }> = ({ selected }) => {
  const whatsapp = getActiveSystemConfig().contacts?.whatsapp || "";
  return (
    <div className="space-y-5 text-[14px] text-ink-700">
      <div className="flex flex-wrap items-center gap-2">
        <BusinessStatus status={selected.status} labels={QUOTE_STATUS_LABELS} />
        <QuotePaymentBadge quote={selected} />
        <span className="text-[13px] text-ink-500">
          Demande du {formatDate(selected.createdAt, { withTime: true })}
        </span>
      </div>

      <QuotePaymentPanel quote={selected} />

      {selected.description && <p className="whitespace-pre-line leading-relaxed">{selected.description}</p>}

      {selected.options?.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.options.map((opt: string) => (
            <Badge key={opt} tone="info">
              {opt}
            </Badge>
          ))}
        </div>
      )}

      {hasProposal(selected) ? (
        <div className="rounded-2xl border border-ink-100 bg-ink-50 p-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-[0.04em] text-ink-500">Montant proposé</p>
              <PriceDisplay amountFcfa={selected.proposalAmountFCFA || selected.budgetFCFA} className="text-[22px]" />
            </div>
            {selected.validUntil && (
              <p className="text-[13px] text-ink-600">Offre valable jusqu'au {formatDate(selected.validUntil)}</p>
            )}
          </div>
          {selected.items?.length > 0 && (
            <ul className="mt-4 divide-y divide-ink-100 rounded-xl border border-ink-100 bg-white">
              {selected.items.map((it, i) => (
                <li key={i} className="flex items-center justify-between gap-3 px-3 py-2 text-[13.5px]">
                  <span className="min-w-0">
                    {it.description}
                    {it.quantity ? <span className="text-ink-500"> × {it.quantity}</span> : null}
                  </span>
                  <PriceDisplay amountFcfa={it.totalFCFA} className="shrink-0 font-semibold" />
                </li>
              ))}
            </ul>
          )}
          {selected.adminNotes && (
            <p className="mt-4 whitespace-pre-line text-[13.5px]">
              <span className="font-semibold text-navy-900">Conditions et délais : </span>
              {selected.adminNotes}
            </p>
          )}
          {selected.assignedExpertName && (
            <p className="mt-2 text-[13.5px]">
              <span className="font-semibold text-navy-900">Ingénieur référent : </span>
              {selected.assignedExpertName}
            </p>
          )}
        </div>
      ) : (
        selected.status !== "REFUSE" &&
        selected.status !== "ANNULE" &&
        (selected.status === "EN_ETUDE" ? (
          <Notice tone="info" title="Demande en cours d'étude">
            Nos ingénieurs étudient votre projet et préparent la proposition chiffrée. La demande ne peut plus être
            annulée en ligne : pour la modifier, écrivez-nous sur WhatsApp.
          </Notice>
        ) : (
          <Notice tone="info">
            Demande bien reçue : nos ingénieurs vont l'étudier. Le devis officiel (PDF) sera disponible ici dès la
            publication de la proposition.
          </Notice>
        ))
      )}

      {whatsapp && (
        <a
          href={whatsappLink(
            whatsapp,
            `Bonjour SEN AURA TECH, je vous contacte à propos de mon devis ${selected.id} (${selected.serviceTitle || ""}).`,
          )}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClass("ghost", "sm", "-ml-4")}
        >
          <MessageCircle className="h-4 w-4" />
          Échanger avec un ingénieur sur WhatsApp
        </a>
      )}
    </div>
  );
};
