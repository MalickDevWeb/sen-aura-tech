import React, { createElement, useState, type ChangeEvent } from "react";
import { Trash2 } from "lucide-react";
import type { PartnerDTO } from "@/services/api/contract/domains/quotes";
import { partnersApi } from "@/services/api/endpoints/partners";
import { isAnonymizedPartner } from "@/domains/partenaires";
import type { DataTableAction } from "@/shared/ui/DataTable/types";
import { useAdminConfirm } from "../../../hooks/useAdminFeedback";

type Confirm = ReturnType<typeof useAdminConfirm>["confirm"];
type Notify = (kind: "error" | "success", message: string) => void;

export function usePartnerTrash(confirm: Confirm, reload: () => Promise<void>, notify: Notify): DataTableAction<PartnerDTO> {
  const [pin, setPin] = useState("");
  return {
    label: "Mettre à la corbeille",
    icon: <Trash2 className="h-4 w-4" />,
    tone: "danger",
    hidden: (partner: PartnerDTO) => isAnonymizedPartner(partner),
    onClick: (partner) => {
      setPin("");
      confirm({
        title: "Mettre ce partenaire à la corbeille ?",
        message: `${partner.companyName} restera restaurable depuis la corbeille.`,
        content: createElement("div", { className: "space-y-2" },
          createElement("label", { htmlFor: "partner-trash-pin", className: "block text-sm font-semibold" }, "Code PIN administrateur"),
          createElement("input", {
            id: "partner-trash-pin", type: "password", inputMode: "numeric", maxLength: 4,
            value: pin,
            onChange: (event: ChangeEvent<HTMLInputElement>) => setPin(event.target.value),
            className: "w-full rounded-xl border border-ink-200 px-3 py-2",
          }),
        ),
        confirmLabel: "Mettre à la corbeille",
        danger: true,
        onConfirm: async () => {
          if (!/^\d{4}$/.test(pin)) return notify("error", "Saisissez le code PIN administrateur (4 chiffres).");
          const result = await partnersApi.moveToTrash(partner.id, pin);
          setPin("");
          if (!result.ok) return notify("error", result.error || "Mise à la corbeille impossible.");
          notify("success", "Partenaire placé dans la corbeille.");
          await reload();
        },
      });
    },
  };
}
