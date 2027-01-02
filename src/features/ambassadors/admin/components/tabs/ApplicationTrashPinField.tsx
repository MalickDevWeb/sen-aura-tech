import { runBatchAction, type useNotice } from "@/shared/ui";
import { useBulkPinAction, type ConfirmAction } from "@/shared/hooks/useBulkPinAction";
export { ApplicationTrashPinField } from "@/shared/components/ApplicationTrashPinField";
import type { AmbassadorApplicationDTO } from "@/services/api/contracts";
import type { AdminActionResult } from "../../types";

export function useBulkApplicationsTrash(
  confirm: ConfirmAction,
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
