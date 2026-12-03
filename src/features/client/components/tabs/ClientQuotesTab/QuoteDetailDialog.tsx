import React from "react";
import { Download, Check, X } from "lucide-react";
import { Button, Dialog } from "@/shared/ui";
import { poleLabel } from "@/shared/utils/format";
import { awaitingDecision, downloadPdf, hasProposal } from "./helpers";
import { QuoteDetailBody } from "./QuoteDetailBody";

interface QuoteDetailDialogProps {
  selected: any | null;
  onClose: () => void;
  busyId: string | null;
  onRefuse: (q: any) => void;
  onAccept: (q: any) => void;
}

/** Fenêtre de détail d'un devis, avec téléchargement du PDF et décision du client. */
export const QuoteDetailDialog: React.FC<QuoteDetailDialogProps> = ({
  selected,
  onClose,
  busyId,
  onRefuse,
  onAccept,
}) => (
  <Dialog
    open={!!selected}
    onClose={onClose}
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
                onClick={() => onRefuse(selected)}
                disabled={busyId === selected.id}
              >
                Refuser
              </Button>
              <Button
                variant="secondary"
                icon={<Check className="h-4 w-4" />}
                loading={busyId === selected.id}
                onClick={() => onAccept(selected)}
              >
                Accepter la proposition
              </Button>
            </>
          )}
        </>
      )
    }
  >
    {selected && <QuoteDetailBody selected={selected} />}
  </Dialog>
);
