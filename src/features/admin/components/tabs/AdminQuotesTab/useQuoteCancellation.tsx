/**
 * Devis (admin) : annulation motivée des devis acceptés et déplacement des devis supprimables dans la corbeille.
 */
import React, { createElement, useRef, useState, type ChangeEvent } from "react";
import { checkQuoteDeletion, type QuoteStatus } from "@/domains/devis";
import type { QuoteRequestDTO } from "@/services/api/contracts";
import { quotesApi } from "@/services/api/endpoints/quotes";
import { cancelReasonSchema } from "@/services/api/contract/domains/cancel-reason";
import { ReasonDialog, runBatchAction } from "@/shared/ui";
import { sessionData } from "@/shared/shell";
import type { useAdminConfirm } from "../../../hooks/useAdminFeedback";
import { useBulkPinAction } from "../../../hooks/useBulkPinAction";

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
  const confirmationPinRef = useRef("");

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

  const remove = (q: QuoteRequestDTO) => {
    confirmationPinRef.current = "";
    return confirm({
      title: "Supprimer ce devis ?",
      message: `La demande ${q.id} (${q.serviceTitle}) sera déplacée dans la corbeille et pourra être restaurée.`,
      content: createElement(
        "div",
        { className: "space-y-2" },
        createElement(
          "label",
          { htmlFor: "admin-quote-trash-pin", className: "block text-sm font-semibold" },
          "PIN de confirmation (4 chiffres)",
        ),
        createElement("input", {
          id: "admin-quote-trash-pin",
          type: "text",
          inputMode: "numeric",
          autoComplete: "off",
          autoCorrect: "off",
          autoCapitalize: "off",
          spellCheck: false,
          maxLength: 4,
          defaultValue: "",
          onChange: (event: ChangeEvent<HTMLInputElement>) => {
            const nextPin = event.target.value.replace(/\D/g, "").slice(0, 4);
            event.target.value = nextPin;
            confirmationPinRef.current = nextPin;
          },
          className: "w-full rounded-xl border border-ink-200 px-3 py-2 font-mono text-lg tracking-[0.35em]",
        }),
      ),
      danger: true,
      onConfirm: async () => {
        const currentPin = confirmationPinRef.current;
        if (!/^\d{4}$/.test(currentPin))
          return notify("error", "Saisissez le PIN de confirmation (4 chiffres).");
        const res = await quotesApi.remove(q.id, currentPin);
        confirmationPinRef.current = "";
        if (res.status === 409) {
          notify("error", `Devis ${q.id} : ${res.error}`);
          if (q.status === "VALIDE") setTarget(q);
          return;
        }
        if (!res.ok) return notify("error", `Suppression impossible : ${res.error}`);
        sessionData.quotes = sessionData.quotes.filter((item) => item.id !== q.id);
        setQuotes(quotes.filter((item) => item.id !== q.id));
        notify("success", `Devis ${q.id} déplacé dans la corbeille.`);
      },
    });
  };

  const confirmWithPin = useBulkPinAction(confirm, notify);

  const bulkRemove = (rows: QuoteRequestDTO[], clear: () => void) =>
    confirmWithPin({
      title: `Supprimer ${rows.length} devis ?`,
      message: "Les demandes sélectionnées seront déplacées dans la corbeille.",
      confirmLabel: "Supprimer",
      onConfirm: async (pin) => {
        const deletedIds = new Set<string>();
        const res = await runBatchAction(rows, async (q) => {
          const r = await quotesApi.remove(q.id, pin);
          if (r.ok) deletedIds.add(q.id);
          return r;
        });
        if (deletedIds.size > 0) {
          sessionData.quotes = sessionData.quotes.filter((item) => !deletedIds.has(item.id));
          setQuotes(quotes.filter((item) => !deletedIds.has(item.id)));
        }
        if (res.failed > 0) notify("error", `${res.succeeded} supprimé(s), ${res.failed} échec(s) : ${res.firstError}`);
        else notify("success", `${res.succeeded} devis déplacé(s) dans la corbeille.`);
        clear();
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

  return { askCancel: setTarget, remove, bulkRemove, cancelDialog };
}
