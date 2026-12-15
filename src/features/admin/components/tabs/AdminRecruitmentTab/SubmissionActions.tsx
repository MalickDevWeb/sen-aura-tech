import React, { useRef } from "react";
import { Save, Trash2 } from "lucide-react";
import { Button } from "@/shared/ui";
import { useAdminConfirm } from "@/features/admin/hooks/useAdminFeedback";
import { ApplicationTrashPinField } from "@/features/ambassadors/admin/components/tabs/ApplicationTrashPinField";
import { recrutementApi } from "@/services/api/endpoints/recrutement";
import type { CvSubmissionDTO } from "@/services/api/contract/domains/recrutement";

interface Props {
  cv: CvSubmissionDTO;
  busy: boolean;
  canDecide: boolean;
  canDelete: boolean;
  onSave: () => void;
  onDeleted: (id: string) => void;
  onError: (message: string) => void;
}

export const SubmissionActions: React.FC<Props> = ({ cv, busy, canDecide, canDelete, onSave, onDeleted, onError }) => {
  const { confirm, confirmDialog } = useAdminConfirm();
  const pinRef = useRef("");

  const remove = () => {
    pinRef.current = "";
    confirm({
      title: "Supprimer définitivement cette candidature ?",
      message: `« ${cv.fullName} » sera effacé avec son CV et sa note interne. Cette action est irréversible.`,
      content: <ApplicationTrashPinField pinRef={pinRef} />,
      danger: true,
      confirmLabel: "Supprimer définitivement",
      onConfirm: async () => {
        if (!/^\d{4}$/.test(pinRef.current)) {
          onError("Saisissez le PIN de confirmation (4 chiffres).");
          return;
        }
        const res = await recrutementApi.deleteSubmission(cv.id, pinRef.current);
        if (!res.ok) {
          onError(res.error || "Suppression impossible.");
          return;
        }
        onDeleted(cv.id);
      },
    });
  };

  return (
    <>
      <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
        {canDelete && (
          <Button variant="ghost" icon={<Trash2 className="h-4 w-4" />} loading={busy} onClick={remove}>
            Supprimer
          </Button>
        )}
        {canDecide && (
          <Button
            className="w-full sm:w-auto sm:min-w-64"
            icon={<Save className="h-4 w-4" />}
            loading={busy}
            onClick={onSave}
          >
            Enregistrer la décision
          </Button>
        )}
      </div>
      {confirmDialog}
    </>
  );
};
