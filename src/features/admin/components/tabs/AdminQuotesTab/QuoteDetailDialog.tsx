/** Devis (admin) : fenêtre de détail d'une demande (client, montants, description) et actions associées. */
import React from "react";
import { CheckCircle2, ClipboardCheck, Download, Sparkles, XCircle } from "lucide-react";
import type { QuoteRequestDTO } from "@/services/api/contracts";
import { formatCurrency } from "@/config/constants";
import { Badge, Button, Dialog } from "@/shared/ui";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import { POLE_LABELS, formatDate } from "@/shared/utils/format";
import { QUOTE_PAYMENT_LABELS, QUOTE_STATUS_LABELS } from "@/domains/devis";
import { canStartReview, downloadPdf, isPending } from "./helpers";

interface QuoteDetailDialogProps {
  detail: QuoteRequestDTO | null;
  onClose: () => void;
  currency: "FCFA" | "EUR";
  recordDecision: (q: QuoteRequestDTO, decision: "ACCEPTE" | "REFUSE") => void;
  startReview: (q: QuoteRequestDTO) => Promise<void>;
  setSelectedQuoteForProposal: (q: QuoteRequestDTO | null) => void;
  /** Droits affichés : `edit` = devis.devis : modifier ; `admin` = décision du client (super-administrateur seul). */
  can: { edit: boolean; admin: boolean };
}

export const QuoteDetailDialog: React.FC<QuoteDetailDialogProps> = ({
  detail,
  onClose,
  currency,
  recordDecision,
  startReview,
  setSelectedQuoteForProposal,
  can,
}) => (
  <Dialog
    open={!!detail}
    onClose={onClose}
    size="lg"
    title={detail?.serviceTitle}
    description={
      detail
        ? `${detail.id} · ${POLE_LABELS[detail.pole] ?? detail.pole} · reçu le ${formatDate(detail.createdAt)}`
        : undefined
    }
    footer={
      detail && (
        <>
          <Button
            variant="ghost"
            icon={<Download className="h-4 w-4" />}
            onClick={() => downloadPdf(detail)}
            className="sm:mr-auto"
          >
            PDF
          </Button>
          {can.edit && canStartReview(detail) && (
            <Button
              variant="outline"
              icon={<ClipboardCheck className="h-4 w-4" />}
              onClick={() => {
                onClose();
                void startReview(detail);
              }}
            >
              Mettre en étude
            </Button>
          )}
          {can.admin && detail.status === "PROPOSITION_ENVOYEE" && (
            <>
              <Button
                variant="outline"
                icon={<XCircle className="h-4 w-4" />}
                onClick={() => {
                  onClose();
                  recordDecision(detail, "REFUSE");
                }}
              >
                Marquer refusé
              </Button>
              <Button
                variant="outline"
                icon={<CheckCircle2 className="h-4 w-4" />}
                onClick={() => {
                  onClose();
                  recordDecision(detail, "ACCEPTE");
                }}
              >
                Marquer accepté
              </Button>
            </>
          )}
          {can.edit && detail.status !== "VALIDE" && detail.status !== "ANNULE" && (
            <Button
              variant="secondary"
              icon={<Sparkles className="h-4 w-4" />}
              onClick={() => {
                setSelectedQuoteForProposal(detail);
                onClose();
              }}
            >
              {isPending(detail) ? "Établir la proposition" : "Modifier la proposition"}
            </Button>
          )}
        </>
      )
    }
  >
    {detail && (
      <div className="space-y-4 text-[14px]">
        <div className="flex flex-wrap items-center gap-2">
          <BusinessStatus status={detail.status} labels={QUOTE_STATUS_LABELS} />
          {detail.paymentStatus && (
            <Badge tone={detail.paymentStatus === "PAYE" ? "success" : "info"}>
              {QUOTE_PAYMENT_LABELS[detail.paymentStatus]}
              {detail.paidAt ? ` le ${formatDate(detail.paidAt)}` : ""}
            </Badge>
          )}
          {detail.partnerName && <Badge tone="gold">Apporté par {detail.partnerName}</Badge>}
          {detail.timeframe && <Badge>Délai : {detail.timeframe}</Badge>}
        </div>
        {detail.status === "ANNULE" && (
          <p className="rounded-2xl border border-ink-100 p-3 text-ink-700">
            <span className="font-semibold text-navy-900">
              Annulé{detail.cancelledAt ? ` le ${formatDate(detail.cancelledAt)}` : ""} :{" "}
            </span>
            {detail.cancelReason || "motif non renseigné"}
            {detail.paymentStatus === "PAYE" && " — paiement à rembourser depuis Paiements."}
          </p>
        )}
        <dl className="grid grid-cols-1 gap-3 rounded-2xl bg-ink-50 p-4 sm:grid-cols-2">
          <div>
            <dt className="text-[12px] text-ink-600">Client</dt>
            <dd className="font-semibold text-navy-900">{detail.userName}</dd>
            <dd className="text-ink-700">{[detail.userPhone, detail.userEmail].filter(Boolean).join(" · ")}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-ink-600">Région</dt>
            <dd className="font-semibold text-navy-900">{detail.region || "—"}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-ink-600">Budget client</dt>
            <dd className="font-semibold text-navy-900">
              {detail.budgetFCFA ? formatCurrency(detail.budgetFCFA, currency) : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-[12px] text-ink-600">Proposition</dt>
            <dd className="font-semibold text-navy-900">
              {detail.proposalAmountFCFA ? formatCurrency(detail.proposalAmountFCFA, currency) : "Pas encore chiffrée"}
            </dd>
          </div>
          {detail.assignedExpertName && (
            <div className="sm:col-span-2">
              <dt className="text-[12px] text-ink-600">Expert assigné</dt>
              <dd className="font-semibold text-navy-900">
                {detail.assignedExpertName}
                {detail.assignedExpertPhone ? ` · ${detail.assignedExpertPhone}` : ""}
              </dd>
            </div>
          )}
        </dl>
        {detail.description && <p className="whitespace-pre-line leading-relaxed text-ink-700">{detail.description}</p>}
        {!!detail.options?.length && (
          <div className="flex flex-wrap gap-1.5">
            {detail.options.map((o, i) => (
              <Badge key={i} tone="info">
                {o}
              </Badge>
            ))}
          </div>
        )}
        {detail.clientNotes && (
          <p className="rounded-2xl border border-ink-100 p-3 text-ink-700">
            <span className="font-semibold text-navy-900">Note du client : </span>
            {detail.clientNotes}
          </p>
        )}
      </div>
    )}
  </Dialog>
);
