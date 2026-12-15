import React, { createElement, useRef, type ChangeEvent } from "react";
import { Trash2 } from "lucide-react";
import type { PartnerDTO } from "@/services/api/contract/domains/quotes";
import { partnersApi } from "@/services/api/endpoints/partners";
import { isAnonymizedPartner } from "@/domains/partenaires";
import { runBatchAction } from "@/shared/ui";
import type { DataTableAction } from "@/shared/ui/DataTable/types";
import { useAdminConfirm } from "../../../hooks/useAdminFeedback";
import { useBulkPinAction } from "../../../hooks/useBulkPinAction";

type Confirm = ReturnType<typeof useAdminConfirm>["confirm"];
type Notify = (kind: "error" | "success", message: string) => void;

export function usePartnerTrash(
  confirm: Confirm,
  reload: () => Promise<void>,
  notify: Notify,
): DataTableAction<PartnerDTO> {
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
        content: createElement(
          "div",
          { className: "space-y-2" },
          createElement(
            "label",
            { htmlFor: "partner-trash-pin", className: "block text-sm font-semibold" },
            "PIN de confirmation (4 chiffres)",
          ),
          createElement("input", {
            id: "partner-trash-pin",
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

export function useBulkPartnerTrash(confirm: Confirm, reload: () => Promise<void>, notify: Notify) {
  const confirmWithPin = useBulkPinAction(confirm, notify);
  return (rows: PartnerDTO[], clear: () => void) =>
    confirmWithPin({
      title: `Mettre ${rows.length} partenaire${rows.length > 1 ? "s" : ""} à la corbeille ?`,
      message: "Les partenaires sélectionnés resteront restaurables depuis la corbeille.",
      confirmLabel: "Mettre à la corbeille",
      onConfirm: async (pin) => {
        const res = await runBatchAction(rows, (p) => partnersApi.moveToTrash(p.id, pin));
        if (res.failed > 0) notify("error", `${res.succeeded} déplacé(s), ${res.failed} échec(s) : ${res.firstError}`);
        else notify("success", `${res.succeeded} partenaire(s) placé(s) dans la corbeille.`);
        clear();
        await reload();
      },
    });
}
