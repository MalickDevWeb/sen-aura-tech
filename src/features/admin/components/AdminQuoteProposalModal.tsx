/**
 * Établissement de la proposition commerciale d'un devis (admin), dans le Dialog partagé.
 * Publication : store.publishQuoteProposal → quotesApi.publishProposal (PUT /api/quotes/:id/proposal).
 * Validation : `quoteProposalSchema` (même schéma que le serveur) ; erreurs sous chaque champ, lignes comprises.
 */
import React, { useEffect, useRef, useState } from "react";
import { Download, Plus, Send, Trash2 } from "lucide-react";
import { QuoteRequestDTO, QuoteItemDTO } from "@/services/api/contracts";
import { formatCurrency } from "@/config/constants";
import { openQuoteDocument } from "@/features/documents";
import { store } from "@/shared/state/store";
import { quoteProposalSchema } from "@/services/api/contract/domains/quotes";
import { useValidatedForm } from "@/shared/validation";
import { Button, Dialog, Input, Select, Textarea, inputClass } from "@/shared/ui";

interface AdminQuoteProposalModalProps {
  isOpen: boolean;
  onClose: () => void;
  quote: QuoteRequestDTO | null;
  adminPros: any[];
  currency: "FCFA" | "EUR";
  onPublish: (updatedQuote: QuoteRequestDTO) => void;
}

const DEFAULT_EXPERT = "Équipe Ingénierie SEN AURA TECH";

export const AdminQuoteProposalModal: React.FC<AdminQuoteProposalModalProps> = ({
  isOpen,
  onClose,
  quote,
  adminPros,
  currency,
  onPublish,
}) => {
  const [proposalAmount, setProposalAmount] = useState<number>(0);
  const [adminNotes, setAdminNotes] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [assignedExpert, setAssignedExpert] = useState(DEFAULT_EXPERT);
  const [items, setItems] = useState<QuoteItemDTO[]>([]);
  const [isPublishing, setIsPublishing] = useState(false);
  const [error, setError] = useState("");
  const formRef = useRef<HTMLDivElement>(null);
  const form = useValidatedForm(quoteProposalSchema);

  useEffect(() => {
    if (!isOpen || !quote) return;
    const initialAmount = quote.proposalAmountFCFA || quote.budgetFCFA || 0;
    setProposalAmount(initialAmount);
    setAdminNotes(quote.adminNotes || "");
    const d = new Date();
    d.setDate(d.getDate() + 30);
    setValidUntil(quote.validUntil || d.toISOString().split("T")[0]);
    setAssignedExpert(quote.assignedExpertName || DEFAULT_EXPERT);
    // Lignes existantes, sinon une seule ligne reprenant l'intitulé et le budget du client.
    setItems(
      quote.items?.length
        ? quote.items
        : [{ description: quote.serviceTitle, quantity: 1, unitPriceFCFA: initialAmount, totalFCFA: initialAmount }],
    );
    setError("");
    form.setServerErrors(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, quote]);

  if (!quote) return null;

  const recompute = (next: QuoteItemDTO[]) => {
    setItems(next);
    const sum = next.reduce((acc, it) => acc + (Number(it.totalFCFA) || 0), 0);
    if (sum > 0) setProposalAmount(sum);
  };

  const updateItem = (index: number, field: keyof QuoteItemDTO, value: any) => {
    const next = [...items];
    const item = { ...next[index], [field]: value };
    if (field === "quantity" || field === "unitPriceFCFA")
      item.totalFCFA = Number(item.quantity) * Number(item.unitPriceFCFA);
    next[index] = item;
    recompute(next);
  };

  const handlePublish = async () => {
    setError("");
    const expertPhone = adminPros.find((p) => p.fullName === assignedExpert)?.phone || "+221 70 533 46 11";
    const proposal = {
      proposalAmountFCFA: proposalAmount,
      items,
      adminNotes,
      validUntil,
      assignedExpertName: assignedExpert,
      assignedExpertPhone: expertPhone,
    };
    await form.submit(
      proposal,
      async (data) => {
        setIsPublishing(true);
        try {
          // Données nettoyées par le schéma (lignes complètes : la description y est obligatoire).
          const clean = data as typeof proposal;
          const res = await store.publishQuoteProposal(quote.id, clean);
          if (!res.ok) {
            if (res.fieldErrors) form.setServerErrors(res.fieldErrors);
            setError(res.error || "Proposition non publiée.");
            return;
          }
          onPublish({ ...quote, ...clean, status: "PROPOSITION_ENVOYEE", publishedAt: new Date().toISOString() });
          onClose();
        } finally {
          setIsPublishing(false);
        }
      },
      formRef.current,
    );
  };

  const handleDownloadAdminPDF = () =>
    openQuoteDocument({
      id: quote.id,
      reference: quote.id,
      pole: quote.pole,
      serviceTitle: quote.serviceTitle,
      description: quote.description,
      region: quote.region || "",
      budgetFCFA: proposalAmount,
      userName: quote.userName,
      userPhone: quote.userPhone,
      userEmail: quote.userEmail,
      status: "PROPOSITION_ENVOYEE",
      createdAt: new Date().toISOString(),
      validUntil: validUntil || undefined,
      items: items.map((it) => ({ description: it.description, totalFCFA: it.totalFCFA })),
    });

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

        <fieldset className="rounded-2xl border border-ink-100">
          <legend className="sr-only">Détail des prestations</legend>
          <div className="flex items-center justify-between gap-3 border-b border-ink-100 bg-ink-50 px-4 py-2.5">
            <span className="text-[13px] font-semibold text-navy-900">Détail des prestations</span>
            <Button
              size="sm"
              variant="soft"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => setItems([...items, { description: "", quantity: 1, unitPriceFCFA: 0, totalFCFA: 0 }])}
            >
              Ajouter une ligne
            </Button>
          </div>
          <ul className="divide-y divide-ink-100">
            {items.map((it, idx) => (
              <li
                key={idx}
                className="grid grid-cols-2 items-center gap-2 px-4 py-3 sm:grid-cols-[1fr_5rem_8rem_8rem_auto]"
              >
                <input
                  name={`items.${idx}.description`}
                  aria-invalid={!!form.errors[`items.${idx}.description`] || undefined}
                  aria-label={`Description de la ligne ${idx + 1}`}
                  value={it.description}
                  placeholder="Description de la prestation"
                  onChange={(e) => updateItem(idx, "description", e.target.value)}
                  className={`${inputClass} col-span-2 h-10 sm:col-span-1`}
                />
                <input
                  name={`items.${idx}.quantity`}
                  aria-invalid={!!form.errors[`items.${idx}.quantity`] || undefined}
                  aria-label={`Quantité de la ligne ${idx + 1}`}
                  type="number"
                  min={1}
                  value={it.quantity}
                  onChange={(e) => updateItem(idx, "quantity", Number(e.target.value))}
                  className={`${inputClass} h-10 text-center`}
                />
                <input
                  name={`items.${idx}.unitPriceFCFA`}
                  aria-invalid={!!form.errors[`items.${idx}.unitPriceFCFA`] || undefined}
                  aria-label={`Prix unitaire FCFA de la ligne ${idx + 1}`}
                  type="number"
                  min={0}
                  step={5000}
                  value={it.unitPriceFCFA}
                  onChange={(e) => updateItem(idx, "unitPriceFCFA", Number(e.target.value))}
                  className={`${inputClass} h-10`}
                />
                <span className="whitespace-nowrap text-[13.5px] font-semibold text-navy-900 sm:text-right">
                  {formatCurrency(it.totalFCFA, currency)}
                </span>
                <button
                  type="button"
                  onClick={() => recompute(items.filter((_, i) => i !== idx))}
                  aria-label={`Supprimer la ligne ${idx + 1}`}
                  className="flex h-9 w-9 items-center justify-center justify-self-end rounded-full text-danger-500 hover:bg-ink-100"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                {(() => {
                  const lineError = ["description", "quantity", "unitPriceFCFA", "totalFCFA"]
                    .map((k) => form.errors[`items.${idx}.${k}`])
                    .find(Boolean);
                  return lineError ? (
                    <p role="alert" className="col-span-2 text-[12.5px] text-danger-500 sm:col-span-5">
                      Ligne {idx + 1} : {lineError}
                    </p>
                  ) : null;
                })()}
              </li>
            ))}
            {!items.length && (
              <li className="px-4 py-4 text-center text-[13px] text-ink-600">
                Aucune ligne : le montant total sera publié seul.
              </li>
            )}
          </ul>
        </fieldset>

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
