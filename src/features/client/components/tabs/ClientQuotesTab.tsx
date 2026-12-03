import React, { useCallback, useState } from "react";
import { FileText, Plus, Download, Check, X, MessageCircle, Eye } from "lucide-react";
import { store } from "@/shared/state/store";
import { quotesApi } from "@/services/api/endpoints/quotes";
import { patchClientData } from "../../hooks/useClientData";
import { openQuoteDocument } from "@/features/documents";
import { getActiveSystemConfig } from "@/config/system-config";
import { getWhatsAppLink } from "@/services/notifications/whatsappHelper";
import {
  Badge,
  Button,
  ConfirmDialog,
  Dialog,
  EmptyState,
  PriceDisplay,
  buttonClass,
  CellText,
  DataTable,
  Notice,
  type DataTableColumn,
} from "@/shared/ui";
import { TabHeader } from "@/shared/components/workspace";
import { formatDate, poleLabel } from "@/shared/utils/format";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";

interface ClientQuotesTabProps {
  myQuotes: any[];
  loading?: boolean;
  onOpenQuoteModal?: () => void;
  /** Liste des devis du tableau de bord (mise à jour après une décision) */
  setAdminQuotes: React.Dispatch<React.SetStateAction<any[]>>;
}

/** Une proposition chiffrée a été publiée par SEN AURA TECH. */
const hasProposal = (q: any) => ["PROPOSITION_ENVOYEE", "VALIDE", "Validé"].includes(q.status);
/** Le client peut encore accepter ou refuser. */
const awaitingDecision = (q: any) => q.status === "PROPOSITION_ENVOYEE";

export const ClientQuotesTab: React.FC<ClientQuotesTabProps> = ({
  myQuotes,
  loading,
  onOpenQuoteModal,
  setAdminQuotes,
}) => {
  const [selected, setSelected] = useState<any | null>(null);
  const [confirmRefuse, setConfirmRefuse] = useState<any | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const closeDetail = useCallback(() => setSelected(null), []);
  const closeRefuse = useCallback(() => setConfirmRefuse(null), []);

  /** Décision du client : PUT /api/quotes/:id/decision */
  const decide = async (q: any, decision: "ACCEPTE" | "REFUSE") => {
    setBusyId(q.id);
    setFeedback(null);
    try {
      const res = await quotesApi.decide(q.id, decision);
      if (!res.ok) throw new Error(res.error || "La décision n'a pas pu être enregistrée.");
      // Statut renvoyé par le serveur ; à défaut, celui que la décision implique.
      const fallback = {
        status: decision === "ACCEPTE" ? "VALIDE" : "REFUSE",
        clientDecision: decision === "ACCEPTE" ? "ACCEPTED" : "REJECTED",
      } as const;
      const updates = res.data?.quote
        ? { status: res.data.quote.status, clientDecision: res.data.quote.clientDecision }
        : fallback;
      patchClientData({ quotes: myQuotes.map((item) => (item.id === q.id ? { ...item, ...updates } : item)) });
      setAdminQuotes((prev) => prev.map((item) => (item.id === q.id ? { ...item, ...updates } : item)));
      setSelected((cur: any) => (cur?.id === q.id ? { ...cur, ...updates } : cur));
      setFeedback({
        tone: "success",
        text:
          decision === "ACCEPTE"
            ? `Proposition ${q.id} acceptée. Notre chef de projet va vous contacter.`
            : `Proposition ${q.id} refusée.`,
      });
    } catch (e: any) {
      setFeedback({ tone: "error", text: e?.message || "La décision n'a pas pu être enregistrée." });
    } finally {
      setBusyId(null);
      setConfirmRefuse(null);
    }
  };

  const downloadPdf = (q: any) =>
    openQuoteDocument({
      id: q.id,
      reference: q.id,
      pole: q.pole,
      serviceTitle: q.serviceTitle,
      description: q.description,
      region: q.region || "",
      budgetFCFA: q.proposalAmountFCFA || q.budgetFCFA || 0,
      userName: q.userName || store.currentUser.fullName,
      userPhone: q.userPhone || store.currentUser.phone,
      userEmail: q.userEmail || store.currentUser.email,
      status: q.status,
      createdAt: q.publishedAt || q.createdAt,
      validUntil: q.validUntil,
      items: q.items?.map((it: any) => ({ description: it.description, totalFCFA: it.totalFCFA })),
    });

  const columns: DataTableColumn<any>[] = [
    {
      key: "quote",
      header: "Devis",
      primary: true,
      render: (q) => (
        <CellText
          icon={<FileText className="h-4 w-4" />}
          title={q.serviceTitle || "Demande de devis"}
          sub={[q.id, poleLabel(q.pole)].filter(Boolean).join(" · ")}
        />
      ),
    },
    { key: "date", header: "Date", render: (q) => formatDate(q.createdAt) || "—" },
    {
      key: "amount",
      header: "Montant",
      render: (q) =>
        hasProposal(q) && (q.proposalAmountFCFA || q.budgetFCFA) ? (
          <PriceDisplay amountFcfa={q.proposalAmountFCFA || q.budgetFCFA} />
        ) : q.budgetFCFA ? (
          <span className="text-ink-600">
            Budget <PriceDisplay amountFcfa={q.budgetFCFA} className="font-semibold" />
          </span>
        ) : (
          <span className="text-ink-500">En étude</span>
        ),
    },
    { key: "status", header: "Statut", aside: true, render: (q) => <BusinessStatus status={q.status} /> },
  ];

  const whatsapp = getActiveSystemConfig().contacts?.whatsapp || "";

  return (
    <div className="space-y-5">
      <TabHeader
        title="Mes devis"
        count={myQuotes.length}
        subtitle="Suivez vos demandes d'étude et acceptez ou refusez les propositions chiffrées de nos ingénieurs."
        actions={
          onOpenQuoteModal && (
            <Button variant="secondary" size="sm" icon={<Plus className="h-4 w-4" />} onClick={onOpenQuoteModal}>
              Demander un devis
            </Button>
          )
        }
      />

      {feedback && <Notice tone={feedback.tone}>{feedback.text}</Notice>}

      <DataTable
        label="Mes demandes de devis"
        rows={myQuotes}
        rowKey={(q) => q.id}
        loading={loading}
        columns={columns}
        actions={(q) => (
          <>
            {awaitingDecision(q) && (
              <Button
                size="sm"
                variant="secondary"
                loading={busyId === q.id}
                icon={<Check className="h-4 w-4" />}
                onClick={() => decide(q, "ACCEPTE")}
              >
                Accepter
              </Button>
            )}
            <Button size="sm" variant="outline" icon={<Eye className="h-4 w-4" />} onClick={() => setSelected(q)}>
              Détails
            </Button>
          </>
        )}
        empty={
          <EmptyState
            icon={<FileText className="h-5 w-5" />}
            title="Aucune demande de devis pour le moment"
            text="Décrivez votre projet sans engagement : nos ingénieurs vous envoient une proposition chiffrée."
            action={
              onOpenQuoteModal && (
                <Button size="sm" onClick={onOpenQuoteModal}>
                  Demander un devis gratuit
                </Button>
              )
            }
          />
        }
      />

      <Dialog
        open={!!selected}
        onClose={closeDetail}
        size="lg"
        title={selected?.serviceTitle || "Détail du devis"}
        description={
          selected ? [selected.id, poleLabel(selected.pole), selected.region].filter(Boolean).join(" · ") : undefined
        }
        footer={
          selected && (
            <>
              {hasProposal(selected) && (
                <Button variant="outline" icon={<Download className="h-4 w-4" />} onClick={() => downloadPdf(selected)}>
                  Télécharger le PDF
                </Button>
              )}
              {awaitingDecision(selected) && (
                <>
                  <Button
                    variant="ghost"
                    icon={<X className="h-4 w-4" />}
                    onClick={() => setConfirmRefuse(selected)}
                    disabled={busyId === selected.id}
                  >
                    Refuser
                  </Button>
                  <Button
                    variant="secondary"
                    icon={<Check className="h-4 w-4" />}
                    loading={busyId === selected.id}
                    onClick={() => decide(selected, "ACCEPTE")}
                  >
                    Accepter la proposition
                  </Button>
                </>
              )}
            </>
          )
        }
      >
        {selected && (
          <div className="space-y-5 text-[14px] text-ink-700">
            <div className="flex flex-wrap items-center gap-2">
              <BusinessStatus status={selected.status} />
              <span className="text-[13px] text-ink-500">
                Demande du {formatDate(selected.createdAt, { withTime: true })}
              </span>
            </div>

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
                    <p className="text-[12px] font-semibold uppercase tracking-[0.04em] text-ink-500">
                      Montant proposé
                    </p>
                    <PriceDisplay
                      amountFcfa={selected.proposalAmountFCFA || selected.budgetFCFA}
                      className="text-[22px]"
                    />
                  </div>
                  {selected.validUntil && (
                    <p className="text-[13px] text-ink-600">Offre valable jusqu'au {formatDate(selected.validUntil)}</p>
                  )}
                </div>
                {selected.items?.length > 0 && (
                  <ul className="mt-4 divide-y divide-ink-100 rounded-xl border border-ink-100 bg-white">
                    {selected.items.map((it: any, i: number) => (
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
              selected.status !== "REFUSE" && (
                <Notice tone="info">
                  Nos ingénieurs étudient votre demande. Le devis officiel (PDF) sera disponible ici dès la publication
                  de la proposition.
                </Notice>
              )
            )}

            {whatsapp && (
              <a
                href={getWhatsAppLink(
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
        )}
      </Dialog>

      <ConfirmDialog
        open={!!confirmRefuse}
        onClose={closeRefuse}
        onConfirm={() => confirmRefuse && decide(confirmRefuse, "REFUSE")}
        title="Refuser cette proposition ?"
        message="Le devis sera marqué comme refusé. Vous pourrez toujours faire une nouvelle demande."
        confirmLabel="Refuser"
        danger
        loading={!!confirmRefuse && busyId === confirmRefuse.id}
      />
    </div>
  );
};
