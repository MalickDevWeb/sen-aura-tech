/**
 * Devis (admin) : « Annuler ce devis accepté » (POST /api/v1/devis/admin/devis/:id/annulation, motif obligatoire) et
 * suppression (= archivage, DELETE /api/quotes/:id). Un devis accepté, annulé ou réglé ne se supprime pas : le serveur
 * répond 409 et l'écran propose l'annulation avec un motif à la place.
 */
import React, { useState } from "react";
import { checkQuoteDeletion, type QuoteStatus } from "@/domains/devis";
import type { QuoteRequestDTO } from "@/services/api/contracts";
import { quotesApi } from "@/services/api/endpoints/quotes";
import { cancelReasonSchema } from "@/services/api/contract/domains/cancel-reason";
import { ReasonDialog } from "@/shared/ui";
import { sessionData } from "@/shared/shell";
import type { useAdminConfirm } from "../../../hooks/useAdminFeedback";

type Notify = (tone: "success" | "error", text: string) => void;
type Confirm = ReturnType<typeof useAdminConfirm>["confirm"];

/** « Annuler ce devis accepté » : seulement pour un devis VALIDE. */
export const canCancelQuote = (q: QuoteRequestDTO) => q.status === "VALIDE";
/** « Supprimer » : masqué quand la règle du domaine l'interdit (devis accepté, annulé ou réglé). */
export const canDeleteQuote = (q: QuoteRequestDTO) =>
  checkQuoteDeletion({ status: q.status as QuoteStatus, paymentStatus: q.paymentStatus }) === null;

export function useQuoteCancellation(
  quotes: QuoteRequestDTO[],
  setQuotes: (list: QuoteRequestDTO[]) => void,
  notify: Notify,
  confirm: Confirm,
) {
  const [target, setTarget] = useState<QuoteRequestDTO | null>(null);

  const cancel = async (reason: string): Promise<string | void> => {
    if (!target) return;
    const res = await quotesApi.cancel(target.id, { reason });
    if (!res.ok || !res.data?.quote) return res.error || "L'annulation n'a pas pu être enregistrée.";
    const saved = res.data.quote as QuoteRequestDTO;
    setQuotes(quotes.map((q) => (q.id === saved.id ? saved : q)));
    notify(
      "success",
      saved.paymentStatus === "PAYE"
        ? `Devis ${saved.id} annulé. Il était déjà payé : le remboursement est à faire depuis Paiements.`
        : `Devis ${saved.id} annulé : paiement attendu, missions non commencées et commission arrêtés.`,
    );
  };

  const remove = (q: QuoteRequestDTO) =>
    confirm({
      title: "Supprimer ce devis ?",
      message: `La demande ${q.id} (${q.serviceTitle}) sera retirée des listes (archivée, jamais effacée).`,
      danger: true,
      onConfirm: async () => {
        const res = await quotesApi.remove(q.id);
        if (res.status === 409) {
          notify("error", `Devis ${q.id} : ${res.error}`);
          if (q.status === "VALIDE") setTarget(q);
          return;
        }
        if (!res.ok) return notify("error", `Suppression impossible : ${res.error}`);
        sessionData.quotes = sessionData.quotes.filter((item) => item.id !== q.id);
        setQuotes(quotes.filter((item) => item.id !== q.id));
        notify("success", `Devis ${q.id} supprimé.`);
      },
    });

  const cancelDialog = (
    <ReasonDialog
      open={!!target}
      onClose={() => setTarget(null)}
      title="Annuler ce devis accepté ?"
      message={
        target
          ? `Devis ${target.id} (${target.userName}) : le paiement attendu, les missions pas encore commencées et la commission du partenaire seront arrêtés. Rien n'est effacé.`
          : undefined
      }
      schema={cancelReasonSchema}
      label="Motif de l'annulation"
      hint="5 caractères minimum, visible par le client."
      confirmLabel="Annuler le devis"
      onConfirm={cancel}
    />
  );

  return { askCancel: setTarget, remove, cancelDialog };
}
