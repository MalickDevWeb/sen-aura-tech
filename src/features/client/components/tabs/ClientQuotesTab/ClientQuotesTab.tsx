import React from "react";
import { FileText, Plus, Check, Eye } from "lucide-react";
import type { QuoteRequestDTO } from "@/services/api/contract/types";
import { Button, ConfirmDialog, EmptyState, DataTable, Notice } from "@/shared/ui";
import { TabHeader } from "@/shared/components/workspace";
import { awaitingDecision } from "./helpers";
import { quoteColumns } from "./columns";
import { useQuoteDecision } from "./useQuoteDecision";
import { QuoteDetailDialog } from "./QuoteDetailDialog";

interface ClientQuotesTabProps {
  myQuotes: QuoteRequestDTO[];
  loading?: boolean;
  onOpenQuoteModal?: () => void;
  /** Liste des devis du tableau de bord (mise à jour après une décision) */
  setAdminQuotes: React.Dispatch<React.SetStateAction<any[]>>;
}

export const ClientQuotesTab: React.FC<ClientQuotesTabProps> = ({
  myQuotes,
  loading,
  onOpenQuoteModal,
  setAdminQuotes,
}) => {
  const { selected, setSelected, confirmRefuse, setConfirmRefuse, busyId, feedback, closeDetail, closeRefuse, decide } =
    useQuoteDecision(myQuotes, setAdminQuotes);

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
        columns={quoteColumns}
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

      <QuoteDetailDialog
        selected={selected}
        onClose={closeDetail}
        busyId={busyId}
        onRefuse={setConfirmRefuse}
        onAccept={(q) => decide(q, "ACCEPTE")}
      />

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
