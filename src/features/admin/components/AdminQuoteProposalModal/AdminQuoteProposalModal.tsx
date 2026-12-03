/**
 * Établissement de la proposition commerciale d'un devis (admin), dans le Dialog partagé.
 * Publication : store.publishQuoteProposal → quotesApi.publishProposal (PUT /api/quotes/:id/proposal).
 * Validation : `quoteProposalSchema` (même schéma que le serveur) ; erreurs sous chaque champ, lignes comprises.
 */
import React from "react";
import { Download, Send } from "lucide-react";
import type { QuoteRequestDTO } from "@/services/api/contracts";
import { formatCurrency } from "@/config/constants";
import { Button, Dialog, Input, Select, Textarea } from "@/shared/ui";
import { DEFAULT_EXPERT } from "./constants";
import { ProposalItems } from "./ProposalItems";
import { useQuoteProposal } from "./useQuoteProposal";

interface AdminQuoteProposalModalProps {
  isOpen: boolean;
  onClose: () => void;
  quote: QuoteRequestDTO | null;
  adminPros: any[];
  currency: "FCFA" | "EUR";
  onPublish: (updatedQuote: QuoteRequestDTO) => void;
}

export const AdminQuoteProposalModal: React.FC<AdminQuoteProposalModalProps> = ({
  isOpen,
  onClose,
  quote,
  adminPros,
  currency,
  onPublish,
}) => {
  const {
    form,
    formRef,
    proposalAmount,
    setProposalAmount,
    adminNotes,
    setAdminNotes,
    validUntil,
    setValidUntil,
    assignedExpert,
    setAssignedExpert,
    items,
    setItems,
    isPublishing,
    error,
    recompute,
    updateItem,
    handlePublish,
    handleDownloadAdminPDF,
  } = useQuoteProposal({ isOpen, onClose, quote, adminPros, onPublish });

  if (!quote) return null;

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      size="xl"
      title={`Proposition commerciale — devis ${quote.id}`}
      description="Fixez le montant officiel, le détail des prestations et les conditions de réalisation."
      footer={
        <>
          <Button
            variant="outline"
            icon={<Download className="h-4 w-4" />}
            onClick={handleDownloadAdminPDF}
            className="sm:mr-auto"
          >
            Aperçu PDF
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button icon={<Send className="h-4 w-4" />} loading={isPublishing} onClick={() => void handlePublish()}>
            Publier au client
          </Button>
        </>
      }
    >
      <div ref={formRef} className="space-y-5">
        {(error || form.errors._form) && (
          <p
            role="alert"
            className="rounded-xl border border-danger-500/40 bg-danger-500/10 px-4 py-3 text-[13.5px] text-navy-900"
          >
            {error || form.errors._form}
          </p>
        )}
        <dl className="grid grid-cols-1 gap-3 rounded-2xl bg-ink-50 p-4 text-[13.5px] sm:grid-cols-2">
          <div>
            <dt className="text-[12px] text-ink-600">Demandeur</dt>
            <dd className="font-semibold text-navy-900">{quote.userName}</dd>
            <dd className="text-ink-700">
              {[quote.userPhone, quote.userEmail, quote.region].filter(Boolean).join(" · ")}
            </dd>
          </div>
          <div>
            <dt className="text-[12px] text-ink-600">Projet</dt>
            <dd className="font-semibold text-navy-900">{quote.serviceTitle}</dd>
            <dd className="text-ink-700">
              Budget client : {quote.budgetFCFA ? formatCurrency(quote.budgetFCFA, currency) : "non précisé"}
            </dd>
          </div>
        </dl>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            name="proposalAmountFCFA"
            label="Montant total (FCFA)"
            required
            type="number"
            min={0}
            step={5000}
            value={proposalAmount || ""}
            error={form.errors.proposalAmountFCFA || undefined}
            onChange={(e) => {
              setProposalAmount(Number(e.target.value));
              form.clearError("proposalAmountFCFA");
            }}
          />
          <Input
            name="validUntil"
            label="Valable jusqu'au"
            type="date"
            value={validUntil}
            error={form.errors.validUntil || undefined}
            onChange={(e) => {
              setValidUntil(e.target.value);
              form.clearError("validUntil");
            }}
          />
          <Select
            name="assignedExpertName"
            error={form.errors.assignedExpertName || undefined}
            label="Expert / chef de projet"
            value={assignedExpert}
            onChange={(e) => setAssignedExpert(e.target.value)}
            options={[
              { value: DEFAULT_EXPERT, label: DEFAULT_EXPERT },
              ...adminPros.map((p) => ({
                value: p.fullName,
                label: `${p.fullName}${p.category ? ` (${p.category})` : ""}`,
              })),
            ]}
          />
        </div>

        <ProposalItems
          items={items}
          errors={form.errors}
          currency={currency}
          setItems={setItems}
          updateItem={updateItem}
          recompute={recompute}
        />

        <Textarea
          name="adminNotes"
          error={form.errors.adminNotes || undefined}
          label="Délais, modalités de règlement et garanties"
          rows={3}
          value={adminNotes}
          placeholder="Ex. délai de réalisation, acompte, garantie…"
          onChange={(e) => setAdminNotes(e.target.value)}
        />
      </div>
    </Dialog>
  );
};
