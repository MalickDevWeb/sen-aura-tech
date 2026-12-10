import React, { useState } from "react";
import { quoteActions, sessionData, useRights } from "@/shared/shell";
import { Ban, ClipboardCheck, Eye, FileText, MessageCircle, Plus, Sparkles, Trash2 } from "lucide-react";
import type { QuoteRequestDTO } from "@/services/api/contracts";
import { quotesApi } from "@/services/api/endpoints/quotes";
import { quoteSubmitSchema } from "@/services/api/contract/domains/quotes";
import { Button, Card, CardHeader, DataTable, useNotice } from "@/shared/ui";
import { AdminQuoteProposalModal } from "../../AdminQuoteProposalModal";
import { AdminFormDialog } from "../../AdminFormDialog";
import { useAdminConfirm } from "../../../hooks/useAdminFeedback";
import { allowIf } from "../../../hooks/teamGate";
import { type AdminDashboardProps } from "../../../types";
import { quoteColumns } from "./columns";
import { NEW_QUOTE_FIELDS, canStartReview, isPending, isValidated, quoteNotifyButton, waLink } from "./helpers";
import { QuoteDetailDialog } from "./QuoteDetailDialog";
import { canCancelQuote, canDeleteQuote, useQuoteCancellation } from "./useQuoteCancellation";
import { useMemberQuotes } from "./useMemberQuotes";

export const AdminQuotesTab: React.FC<AdminDashboardProps> = ({
  adminQuotes,
  setAdminQuotes,
  adminQuoteFilter,
  setAdminQuoteFilter,
  selectedQuoteForProposal,
  setSelectedQuoteForProposal,
  adminPros,
  currency,
}) => {
  const { confirm, confirmDialog } = useAdminConfirm();
  const { notify, noticeEl } = useNotice();
  const [creating, setCreating] = useState(false);
  const [detail, setDetail] = useState<QuoteRequestDTO | null>(null);
  // devis.devis : modifier (proposition, mise en étude), supprimer (annulation d'un devis accepté) ; les routes sans
  // permission d'équipe (création pour un client, décision du client, suppression) restent au super-administrateur.
  const can = useRights({
    edit: ["devis.devis", "modifier"],
    cancel: ["devis.devis", "supprimer"],
    admin: "superAdmin",
  });
  useMemberQuotes(!can.admin, setAdminQuotes);

  // Doublons d'identifiant possibles entre store et API : on n'affiche chaque devis qu'une fois.
  const quotes = adminQuotes.filter((q, i, all) => all.findIndex((x) => x.id === q.id) === i);
  const cancellation = useQuoteCancellation(adminQuotes, setAdminQuotes, notify, confirm);

  const recordDecision = (q: QuoteRequestDTO, decision: "ACCEPTE" | "REFUSE") =>
    confirm({
      title: decision === "ACCEPTE" ? "Enregistrer l'acceptation ?" : "Enregistrer le refus ?",
      message: `Décision du client ${q.userName} pour le devis ${q.id}.`,
      confirmLabel: decision === "ACCEPTE" ? "Marquer accepté" : "Marquer refusé",
      onConfirm: async () => {
        const res = await quoteActions.recordClientDecision(q.id, decision);
        if (!res.ok) return notify("error", `Devis ${q.id} : ${res.error}`);
        const saved = sessionData.quotes.find((item) => item.id === q.id);
        const status = decision === "ACCEPTE" ? "VALIDE" : "REFUSE";
        setAdminQuotes(
          adminQuotes.map((item) =>
            item.id === q.id
              ? (saved ?? { ...item, status, clientDecision: decision === "ACCEPTE" ? "ACCEPTED" : "REJECTED" })
              : item,
          ),
        );
        notify("success", `Devis ${q.id} marqué ${decision === "ACCEPTE" ? "accepté" : "refusé"}.`);
      },
    });

  const createQuote = async (_v: Record<string, string>, data: any) => {
    const res = await quotesApi.submit(data);
    if (!res.ok || !res.data?.quote)
      return { error: `Devis non créé : ${res.error}`, fieldErrors: (res.data as any)?.fieldErrors };
    const saved = res.data.quote as unknown as QuoteRequestDTO;
    setAdminQuotes([saved, ...adminQuotes.filter((q) => q.id !== saved.id)]);
    notify("success", `Devis ${saved.id} créé.`);
  };
  /** EN_ATTENTE → EN_ETUDE : le client voit « En étude » et ne peut plus annuler sa demande. */
  const startReview = async (q: QuoteRequestDTO) => {
    const res = await quotesApi.startReview(q.id);
    if (!res.ok || !res.data?.quote) return notify("error", `Devis ${q.id} : ${res.error}`);
    const saved = res.data.quote as unknown as QuoteRequestDTO;
    setAdminQuotes(adminQuotes.map((item) => (item.id === saved.id ? saved : item)));
    notify("success", `Devis ${q.id} mis en étude : le client voit désormais « En étude ».`);
  };
  const columns = quoteColumns(currency);

  return (
    <div className="space-y-5">
      {noticeEl}
      <Card padding="lg">
        <CardHeader title={`Devis & projets (${quotes.length})`} />
        <p className="-mt-2 mb-4 text-[13.5px] text-ink-600">
          Étudiez les demandes, chiffrez et publiez la proposition : le client peut alors télécharger son devis PDF.
        </p>
        <DataTable<QuoteRequestDTO>
          pageSize={10}
          label="Demandes de devis"
          rows={quotes}
          rowKey={(q) => q.id}
          columns={columns}
          searchText={(q) => `${q.id} ${q.serviceTitle} ${q.userName} ${q.userPhone} ${q.userEmail ?? ""}`}
          searchPlaceholder="Référence, projet ou client…"
          filter={adminQuoteFilter}
          onFilterChange={setAdminQuoteFilter}
          canSelect={canDeleteQuote}
          bulkActions={can.admin ? [{ label: "Supprimer", icon: <Trash2 className="h-4 w-4" />, tone: "danger", onClick: cancellation.bulkRemove }] : undefined}
          filters={[
            { id: "ALL", label: "Tous" },
            { id: "EN_ATTENTE", label: "À chiffrer", match: isPending },
            {
              id: "PROPOSITION_ENVOYEE",
              label: "Proposition envoyée",
              match: (q) => q.status === "PROPOSITION_ENVOYEE",
            },
            { id: "VALIDE", label: "Acceptés", match: isValidated },
            { id: "REFUSE", label: "Refusés", match: (q) => q.status === "REFUSE" },
            { id: "ANNULE", label: "Annulés", match: (q) => q.status === "ANNULE" },
          ]}
          toolbar={
            can.admin && (
              <Button
                variant="secondary"
                size="sm"
                icon={<Plus className="h-4 w-4" />}
                onClick={() => setCreating(true)}
              >
                Nouveau devis
              </Button>
            )
          }
          actions={[
            allowIf(can.edit, {
              label: (q) => (isPending(q) ? "Chiffrer" : "Modifier"),
              icon: <Sparkles className="h-4 w-4" />,
              tone: "primary",
              hidden: (q) => q.status === "ANNULE",
              onClick: (q) => setSelectedQuoteForProposal(q),
            }),
            allowIf(can.edit, {
              label: "Mettre en étude",
              icon: <ClipboardCheck className="h-4 w-4" />,
              hidden: (q) => !canStartReview(q),
              onClick: (q) => void startReview(q),
            }),
            { label: "Détail", icon: <Eye className="h-4 w-4" />, onClick: (q) => setDetail(q) },
            {
              label: "WhatsApp",
              icon: <MessageCircle className="h-4 w-4" />,
              href: waLink,
              hidden: (q) => !q.userPhone,
              onClick: () => {},
            },
            allowIf(can.cancel, {
              label: "Annuler ce devis accepté",
              icon: <Ban className="h-4 w-4" />,
              tone: "danger",
              hidden: (q) => !canCancelQuote(q),
              onClick: (q) => cancellation.askCancel(q),
            }),
            allowIf(can.admin, {
              label: "Supprimer",
              icon: <Trash2 className="h-4 w-4" />,
              tone: "danger",
              hidden: (q) => !canDeleteQuote(q),
              onClick: cancellation.remove,
            }),
          ]}
          empty={{
            icon: <FileText className="h-5 w-5" />,
            title: "Aucun devis",
            text: "Les demandes de devis soumises par les clients apparaîtront ici.",
          }}
        />
      </Card>
      <QuoteDetailDialog
        detail={detail}
        onClose={() => setDetail(null)}
        currency={currency}
        recordDecision={recordDecision}
        startReview={startReview}
        can={can}
        setSelectedQuoteForProposal={setSelectedQuoteForProposal}
      />

      <AdminFormDialog
        open={creating}
        onClose={() => setCreating(false)}
        title="Nouveau devis"
        fields={NEW_QUOTE_FIELDS}
        schema={quoteSubmitSchema}
        submitLabel="Créer le devis"
        onSubmit={createQuote}
      />

      <AdminQuoteProposalModal
        isOpen={!!selectedQuoteForProposal}
        quote={selectedQuoteForProposal}
        onClose={() => setSelectedQuoteForProposal(null)}
        adminPros={adminPros}
        currency={currency}
        onPublish={(updated) => {
          setAdminQuotes(adminQuotes.map((item) => (item.id === updated.id ? updated : item)));
          notify("success", `Proposition du devis ${updated.id} publiée.`, quoteNotifyButton(updated));
        }}
      />

      {confirmDialog}
      {cancellation.cancelDialog}
    </div>
  );
};
