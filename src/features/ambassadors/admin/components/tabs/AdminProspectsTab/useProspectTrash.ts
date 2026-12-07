import { createElement, useState, type ChangeEvent } from "react";
import { useAdminConfirm } from "@/features/admin";
import { useNotice } from "@/shared/ui";
import type { AmbassadorProspectDTO } from "@/services/api/contracts";
import type { AdminActionResult } from "../../../types";

export function useProspectTrash(onDelete: (id: string, pin: string) => Promise<AdminActionResult>) {
  const [pin, setPin] = useState("");
  const { confirm, confirmDialog } = useAdminConfirm();
  const { notify, noticeEl } = useNotice();
  const moveToTrash = (prospect: AmbassadorProspectDTO) => {
    setPin("");
    confirm({
      title: "Mettre ce prospect dans la corbeille ?",
      message: `${prospect.companyName} pourra être restauré ou supprimé définitivement depuis la corbeille.`,
      content: createElement(
        "div",
        { className: "space-y-2" },
        createElement(
          "label",
          { htmlFor: "prospect-trash-pin", className: "block text-sm font-semibold" },
          "Code PIN administrateur",
        ),
        createElement("input", {
          id: "prospect-trash-pin",
          type: "password",
          inputMode: "numeric",
          maxLength: 6,
          value: pin,
          onChange: (event: ChangeEvent<HTMLInputElement>) => setPin(event.target.value),
          className: "w-full rounded-xl border border-ink-200 px-3 py-2",
        }),
      ),
      danger: true,
      confirmLabel: "Mettre dans la corbeille",
      onConfirm: async () => {
        if (!/^\d{4,6}$/.test(pin)) return notify("error", "Saisissez le code PIN administrateur (4 à 6 chiffres).");
        const result = await onDelete(prospect.id, pin);
        if (!result.ok) notify("error", result.error || "Déplacement impossible.");
        else setPin("");
      },
    });
  };
  return { moveToTrash, confirmDialog, noticeEl };
}
