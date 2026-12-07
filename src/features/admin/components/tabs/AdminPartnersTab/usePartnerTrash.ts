import { createElement, useState, type ChangeEvent, type Dispatch, type SetStateAction } from "react";
import type { PartnerDTO } from "@/services/api/contract/domains/quotes";
import { adminApi } from "@/services/api/endpoints/admin";
import type { useNotice } from "@/shared/ui";
import type { useAdminConfirm } from "../../../hooks/useAdminFeedback";

export function usePartnerTrash(
  setPartners: Dispatch<SetStateAction<PartnerDTO[]>>,
  notify: ReturnType<typeof useNotice>["notify"],
  confirm: ReturnType<typeof useAdminConfirm>["confirm"],
) {
  const [confirmationPin, setConfirmationPin] = useState("");
  return (partner: PartnerDTO) => {
    setConfirmationPin("");
    confirm({
      title: "Mettre ce partenaire dans la corbeille ?",
      message: `${partner.companyName} pourra être restauré ou supprimé définitivement depuis la corbeille.`,
      content: createElement(
        "div",
        { className: "space-y-2" },
        createElement(
          "label",
          { htmlFor: "partner-trash-pin", className: "block text-sm font-semibold" },
          "Code PIN administrateur",
        ),
        createElement("input", {
          id: "partner-trash-pin",
          type: "password",
          inputMode: "numeric",
          maxLength: 6,
          value: confirmationPin,
          onChange: (event: ChangeEvent<HTMLInputElement>) => setConfirmationPin(event.target.value),
          className: "w-full rounded-xl border border-ink-200 px-3 py-2",
        }),
      ),
      danger: true,
      confirmLabel: "Mettre dans la corbeille",
      onConfirm: async () => {
        if (!/^\d{4,6}$/.test(confirmationPin))
          return notify("error", "Saisissez le code PIN administrateur (4 à 6 chiffres).");
        const result = await adminApi.moveToTrash("PARTNER", partner.id, confirmationPin);
        setConfirmationPin("");
        if (!result.ok) return notify("error", result.error || "Déplacement impossible.");
        setPartners((list) => list.filter((item) => item.id !== partner.id));
        notify("success", `${partner.companyName} déplacé dans la corbeille.`);
      },
    });
  };
}
