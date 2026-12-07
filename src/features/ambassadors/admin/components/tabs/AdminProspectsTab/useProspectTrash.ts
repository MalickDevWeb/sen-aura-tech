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
          value: pin,
          onChange: (event: ChangeEvent<HTMLInputElement>) => setPin(event.target.value.replace(/\D/g, "").slice(0, 4)),
          className: "w-full rounded-xl border border-ink-200 px-3 py-2 font-mono text-lg tracking-[0.35em]",
        }),
      ),
      danger: true,
      confirmLabel: "Mettre dans la corbeille",
      onConfirm: async () => {
        if (!/^\d{4}$/.test(pin)) return notify("error", "Saisissez le PIN de confirmation (4 chiffres).");
        const result = await onDelete(prospect.id, pin);
        if (!result.ok) notify("error", result.error || "Déplacement impossible.");
        else setPin("");
      },
    });
  };
  return { moveToTrash, confirmDialog, noticeEl };
}
