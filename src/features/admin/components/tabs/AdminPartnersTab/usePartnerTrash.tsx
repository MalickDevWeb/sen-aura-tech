import React, { createElement, useRef, type ChangeEvent } from "react";
import { Trash2 } from "lucide-react";
import type { PartnerDTO } from "@/services/api/contract/domains/quotes";
import { partnersApi } from "@/services/api/endpoints/partners";
import { isAnonymizedPartner } from "@/domains/partenaires";
import type { DataTableAction } from "@/shared/ui/DataTable/types";
import { useAdminConfirm } from "../../../hooks/useAdminFeedback";

type Confirm = ReturnType<typeof useAdminConfirm>["confirm"];
type Notify = (kind: "error" | "success", message: string) => void;

export function usePartnerTrash(confirm: Confirm, reload: () => Promise<void>, notify: Notify): DataTableAction<PartnerDTO> {
  const pinRef = useRef("");
  return {
    label: "Mettre à la corbeille",
    icon: <Trash2 className="h-4 w-4" />,
    tone: "danger",
    hidden: (partner: PartnerDTO) => isAnonymizedPartner(partner),
    onClick: (partner) => {
      pinRef.current = "";
      confirm({
        title: "Mettre ce partenaire à la corbeille ?",
        message: `${partner.companyName} restera restaurable depuis la corbeille.`,
        content: createElement("div", { className: "space-y-2" },
          createElement("label", { htmlFor: "partner-trash-pin", className: "block text-sm font-semibold" }, "PIN de confirmation (4 chiffres)"),
          createElement("input", {
            id: "partner-trash-pin", type: "text", inputMode: "numeric", autoComplete: "off", autoCorrect: "off",
            autoCapitalize: "off", spellCheck: false, maxLength: 4,
            defaultValue: "",
            onChange: (event: ChangeEvent<HTMLInputElement>) => {
              const nextPin = event.target.value.replace(/\D/g, "").slice(0, 4);
              event.target.value = nextPin;
              pinRef.current = nextPin;
            },
            className: "w-full rounded-xl border border-ink-200 px-3 py-2 font-mono text-lg tracking-[0.35em]",
          }),
        ),
        confirmLabel: "Mettre à la corbeille",
        danger: true,
        onConfirm: async () => {
          const currentPin = pinRef.current;
          if (!/^\d{4}$/.test(currentPin)) return notify("error", "Saisissez le code PIN administrateur (4 chiffres).");
          const result = await partnersApi.moveToTrash(partner.id, currentPin);
          pinRef.current = "";
          if (!result.ok) return notify("error", result.error || "Mise à la corbeille impossible.");
          notify("success", "Partenaire placé dans la corbeille.");
          await reload();
        },
      });
    },
  };
}
