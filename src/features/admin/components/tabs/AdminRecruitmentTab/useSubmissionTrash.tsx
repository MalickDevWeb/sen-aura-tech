import { useRef } from "react";
import { ApplicationTrashPinField } from "@/features/ambassadors/admin/components/tabs/ApplicationTrashPinField";
import { useAdminConfirm } from "@/features/admin/hooks/useAdminFeedback";
import { recrutementApi } from "@/services/api/endpoints/recrutement";
import type { CvSubmissionDTO } from "@/services/api/contract/domains/recrutement";
import { useNotice } from "@/shared/ui";

export function useSubmissionTrash(remove: (id: string) => void, setOpenId: (id: string | null) => void) {
  const { confirm, confirmDialog } = useAdminConfirm();
  const { notify, noticeEl } = useNotice();
  const pinRef = useRef("");

  const removeOne = (c: CvSubmissionDTO) => {
    pinRef.current = "";
    confirm({
      title: "Supprimer définitivement cette candidature ?",
      message: `« ${c.fullName} » sera effacé avec son CV et sa note interne. Cette action est irréversible.`,
      content: <ApplicationTrashPinField pinRef={pinRef} />,
      danger: true,
      confirmLabel: "Supprimer définitivement",
      onConfirm: async () => {
        if (!/^\d{4}$/.test(pinRef.current)) {
          notify("error", "Saisissez le PIN de confirmation (4 chiffres).");
          return;
        }
        const res = await recrutementApi.deleteSubmission(c.id, pinRef.current);
        if (!res.ok) {
          notify("error", res.error || "Suppression impossible.");
          return;
        }
        remove(c.id);
        setOpenId(null);
        notify("success", `Candidature de ${c.fullName} supprimée définitivement.`);
      },
    });
  };

  const removeMany = (selected: CvSubmissionDTO[], clear: () => void) => {
    pinRef.current = "";
    confirm({
      title: `Supprimer ${selected.length} candidature${selected.length > 1 ? "s" : ""} définitivement ?`,
      message: "Les CV, notes internes et historiques locaux seront supprimés définitivement.",
      content: <ApplicationTrashPinField pinRef={pinRef} />,
      danger: true,
      confirmLabel: "Supprimer définitivement",
      onConfirm: async () => {
        if (!/^\d{4}$/.test(pinRef.current)) {
          notify("error", "Saisissez le PIN de confirmation (4 chiffres).");
          return;
        }
        let succeeded = 0;
        let firstError: string | undefined;
        for (const c of selected) {
          const res = await recrutementApi.deleteSubmission(c.id, pinRef.current);
          if (res.ok) {
            succeeded += 1;
            remove(c.id);
          } else {
            firstError ||= res.error || "Opération impossible.";
            if (res.status === 401 || res.status === 403) break;
          }
        }
        clear();
        const failed = selected.length - succeeded;
        if (failed > 0) notify("error", `${succeeded} supprimée(s), ${failed} échec(s) : ${firstError}`);
        else
          notify(
            "success",
            `${succeeded} candidature${succeeded > 1 ? "s" : ""} supprimée${succeeded > 1 ? "s" : ""}.`,
          );
      },
    });
  };

  return { removeOne, removeMany, confirmDialog, noticeEl };
}
