import React, { type ChangeEvent } from "react";
import { runBatchAction, type useNotice } from "@/shared/ui";
import type { useAdminConfirm } from "@/features/admin";
import { useBulkPinAction } from "@/features/admin/hooks/useBulkPinAction";
import type { AmbassadorApplicationDTO } from "@/services/api/contracts";
import type { AdminActionResult } from "../../types";

interface ApplicationTrashPinFieldProps {
  pinRef: { current: string };
}

export const ApplicationTrashPinField: React.FC<ApplicationTrashPinFieldProps> = ({ pinRef }) => (
  <div className="space-y-2">
    <label htmlFor="ambassador-trash-pin" className="block text-sm font-semibold">
      PIN de confirmation (4 chiffres)
    </label>
    <input
      id="ambassador-trash-pin"
      type="text"
      inputMode="numeric"
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      spellCheck={false}
      maxLength={4}
      defaultValue=""
      onChange={(event: ChangeEvent<HTMLInputElement>) => {
        const pin = event.target.value.replace(/\D/g, "").slice(0, 4);
        event.target.value = pin;
        pinRef.current = pin;
      }}
      className="w-full rounded-xl border border-ink-200 px-3 py-2 font-mono text-lg tracking-[0.35em]"
    />
  </div>
);

export function useBulkApplicationsTrash(
  confirm: ReturnType<typeof useAdminConfirm>["confirm"],
  notify: ReturnType<typeof useNotice>["notify"],
  onDelete: (id: string, pin: string) => Promise<AdminActionResult>,
) {
  const confirmWithPin = useBulkPinAction(confirm, notify);
  return (selected: AmbassadorApplicationDTO[], clear: () => void) =>
    confirmWithPin({
      title: `Mettre ${selected.length} candidature${selected.length > 1 ? "s" : ""} dans la corbeille ?`,
      message: "Les candidatures sélectionnées pourront être restaurées ou purgées depuis la corbeille.",
      confirmLabel: "Mettre dans la corbeille",
      onConfirm: async (pin) => {
        const res = await runBatchAction(selected, (app) => onDelete(app.id, pin));
        if (res.failed > 0) notify("error", `${res.succeeded} déplacée(s), ${res.failed} échec(s) : ${res.firstError}`);
        else notify("success", `${res.succeeded} candidature(s) déplacée(s) dans la corbeille.`);
        clear();
      },
    });
}
