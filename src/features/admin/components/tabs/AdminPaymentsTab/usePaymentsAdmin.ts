/** Paiements (admin) : liste filtrée des encaissements et décisions (confirmer, échec, annulation, remboursement). */
import { useCallback, useEffect, useState } from "react";
import { paymentsApi, type AdminPaymentsFilter } from "@/services/api/endpoints/payments";
import { fieldErrorsOf } from "@/services/api/endpoints/admin";
import type { PaymentDTO } from "@/services/api/contract/domains/payments.schemas";
import type { useNotice } from "@/shared/ui";
import type { AdminSubmitResult } from "../../AdminFormDialog";

type Notify = ReturnType<typeof useNotice>["notify"];
export type PaymentDialog = { kind: "confirm" | "fail" | "cancel" | "refund"; payment: PaymentDTO } | null;

export function usePaymentsAdmin(notify: Notify) {
  const [filter, setFilter] = useState<AdminPaymentsFilter>({ status: "EN_ATTENTE" });
  const [rows, setRows] = useState<PaymentDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<PaymentDialog>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    const res = await paymentsApi.adminList(filter);
    if (res.ok) setRows(res.data?.payments ?? []);
    setError(res.ok ? null : res.error || "Paiements indisponibles.");
    setLoading(false);
  }, [filter]);

  useEffect(() => {
    void reload();
  }, [reload]);

  /** Remplace la ligne modifiée (ou la retire si elle ne correspond plus au filtre de statut). */
  const replace = (p: PaymentDTO) =>
    setRows((list) =>
      list.flatMap((x) =>
        x.id !== p.id ? [x] : filter.status && filter.status !== "ALL" && filter.status !== p.status ? [] : [p],
      ),
    );

  const submit = async (data: Record<string, unknown>): Promise<AdminSubmitResult> => {
    if (!dialog) return;
    const { kind, payment } = dialog;
    const res =
      kind === "confirm"
        ? await paymentsApi.confirm(payment.id, data as { operatorReference?: string; note?: string })
        : kind === "fail"
          ? await paymentsApi.fail(payment.id, data as { reason?: string })
          : await paymentsApi.refund(
              payment.id,
              data as { amountFCFA: number; reason: string; operatorReference: string },
            );
    if (!res.ok || !res.data) return { error: res.error || "Action non enregistrée.", fieldErrors: fieldErrorsOf(res) };
    replace(res.data.payment);
    const label = `${payment.reference} (${payment.payerName})`;
    notify(
      "success",
      kind === "confirm"
        ? `Paiement ${label} confirmé : l'objet est servi.`
        : kind === "fail"
          ? `Paiement ${label} déclaré en échec : le client peut réessayer.`
          : `Remboursement enregistré pour ${label}.`,
    );
  };

  /** « Annuler le paiement » (motif obligatoire) : renvoie le message d'erreur affiché dans la fenêtre, sinon rien. */
  const cancel = async (reason: string): Promise<string | void> => {
    if (dialog?.kind !== "cancel") return;
    const { payment } = dialog;
    const res = await paymentsApi.cancel(payment.id, { reason });
    if (!res.ok || !res.data) {
      if (res.status === 409) void reload();
      return res.error || "L'annulation n'a pas pu être enregistrée.";
    }
    replace(res.data.payment);
    notify(
      "success",
      `Paiement ${payment.reference} (${payment.payerName}) annulé. L'objet d'origine n'est pas modifié.`,
    );
  };

  return { filter, setFilter, rows, loading, error, reload, dialog, setDialog, submit, cancel };
}
