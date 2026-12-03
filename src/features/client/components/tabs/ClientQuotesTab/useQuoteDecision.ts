import type React from "react";
import { useCallback, useState } from "react";
import { quotesApi } from "@/services/api/endpoints/quotes";
import type { QuoteRequestDTO } from "@/services/api/contract/types";
import { patchClientData } from "../../../hooks/useClientData";

/** Sélection, refus à confirmer et décision du client sur une proposition de devis. */
export const useQuoteDecision = (myQuotes: any[], setAdminQuotes: React.Dispatch<React.SetStateAction<any[]>>) => {
  const [selected, setSelected] = useState<QuoteRequestDTO | null>(null);
  const [confirmRefuse, setConfirmRefuse] = useState<QuoteRequestDTO | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const closeDetail = useCallback(() => setSelected(null), []);
  const closeRefuse = useCallback(() => setConfirmRefuse(null), []);

  /** Décision du client : PUT /api/quotes/:id/decision */
  const decide = async (q: QuoteRequestDTO, decision: "ACCEPTE" | "REFUSE") => {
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
      setSelected((cur) => (cur?.id === q.id ? { ...cur, ...updates } : cur));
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

  return { selected, setSelected, confirmRefuse, setConfirmRefuse, busyId, feedback, closeDetail, closeRefuse, decide };
};
