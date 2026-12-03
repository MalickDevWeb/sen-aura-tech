/** Proposition commerciale (admin) : état du formulaire, lignes, publication et aperçu PDF. */
import { useEffect, useRef, useState } from "react";
import { quoteActions } from "@/shared/shell";
import type { QuoteRequestDTO, QuoteItemDTO } from "@/services/api/contracts";
import { openQuoteDocument } from "@/features/documents";
import { quoteProposalSchema } from "@/services/api/contract/domains/quotes";
import { useValidatedForm } from "@/shared/validation";
import { DEFAULT_EXPERT } from "./constants";

interface UseQuoteProposalArgs {
  isOpen: boolean;
  onClose: () => void;
  quote: QuoteRequestDTO | null;
  adminPros: any[];
  onPublish: (updatedQuote: QuoteRequestDTO) => void;
}

export function useQuoteProposal({ isOpen, onClose, quote, adminPros, onPublish }: UseQuoteProposalArgs) {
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
    if (!quote) return;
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
          const res = await quoteActions.publishProposal(quote.id, clean);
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

  const handleDownloadAdminPDF = () => {
    if (!quote) return;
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
  };

  return {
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
  };
}
