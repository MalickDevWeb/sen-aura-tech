import { createElement, useRef, type ChangeEvent } from "react";
import { useAdminConfirm } from "@/shared/hooks/useAdminConfirm";
import { useBulkPinAction } from "@/shared/hooks/useBulkPinAction";
import { runBatchAction, useNotice } from "@/shared/ui";
import type { AmbassadorProspectDTO } from "@/services/api/contracts";
import type { AdminActionResult } from "../../../types";

export function useProspectTrash(onDelete: (id: string, pin: string) => Promise<AdminActionResult>) {
  const pinRef = useRef("");
  const { confirm, confirmDialog } = useAdminConfirm();
  const { notify, noticeEl } = useNotice();
  const confirmWithPin = useBulkPinAction(confirm, notify);
  const moveToTrash = (prospect: AmbassadorProspectDTO) => {
    pinRef.current = "";
    confirm({
      title: "Mettre ce prospect dans la corbeille ?",
      message: `${prospect.companyName} pourra être restauré ou supprimé définitivement depuis la corbeille.`,
      content: createElement(
        "div",
        { className: "space-y-2" },
        createElement(
          "label",
          { htmlFor: "prospect-trash-pin", className: "block text-sm font-semibold" },
          "PIN de confirmation (4 chiffres)",
        ),
        createElement("input", {
          id: "prospect-trash-pin",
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
            pinRef.current = nextPin;
          },
          className: "w-full rounded-xl border border-ink-200 px-3 py-2 font-mono text-lg tracking-[0.35em]",
        }),
      ),
      danger: true,
      confirmLabel: "Mettre dans la corbeille",
      onConfirm: async () => {
        const currentPin = pinRef.current;
        if (!/^\d{4}$/.test(currentPin)) return notify("error", "Saisissez le PIN de confirmation (4 chiffres).");
        const result = await onDelete(prospect.id, currentPin);
        if (!result.ok) notify("error", result.error || "Déplacement impossible.");
        else {
          pinRef.current = "";
        }
      },
    });
  };
  const bulkMoveToTrash = (selected: AmbassadorProspectDTO[], clear: () => void) =>
    confirmWithPin({
      title: `Mettre ${selected.length} prospect${selected.length > 1 ? "s" : ""} à la corbeille ?`,
      message: "Les prospects sélectionnés pourront être restaurés depuis la corbeille.",
      confirmLabel: "Supprimer",
      onConfirm: async (pin) => {
        const res = await runBatchAction(selected, (p) => onDelete(p.id, pin));
        if (res.failed > 0) notify("error", `${res.succeeded} supprimé(s), ${res.failed} échec(s) : ${res.firstError}`);
        else notify("success", `${res.succeeded} prospect(s) déplacé(s) dans la corbeille.`);
        clear();
      },
    });
  return { moveToTrash, bulkMoveToTrash, confirmDialog, noticeEl };
}
