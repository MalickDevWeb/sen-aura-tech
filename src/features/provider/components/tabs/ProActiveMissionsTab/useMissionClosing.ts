import { useCallback, useState } from "react";
import { uploadToCloudinary } from "@/services/api/cloudinary";
import { proMissionStatusSchema } from "@/services/api/contract/domains/workspace";
import { useValidatedForm } from "@/shared/validation";
import type { Mission } from "../../../hooks/useProDashboard";
import type { FinalizeMission } from "./types";

/** État et actions de la boîte de clôture d'une intervention (rapport, photo, validation). */
export function useMissionClosing(onFinalize: FinalizeMission) {
  const [closing, setClosing] = useState<Mission | null>(null);
  const [report, setReport] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [finalizeError, setFinalizeError] = useState("");
  const form = useValidatedForm(proMissionStatusSchema);
  const { setServerErrors } = form;

  const closeDialog = useCallback(() => {
    setClosing(null);
    setReport("");
    setPhotoUrl("");
    setUploadError("");
    setFinalizeError("");
    setServerErrors(null);
  }, [setServerErrors]);

  /** Clôture validée par proMissionStatusSchema (même schéma que le serveur). */
  const finalize = async (mission: Mission) => {
    setFinalizeError("");
    await form.submit({ status: "TERMINEE", technicianReport: report, completionPhoto: photoUrl }, async (input) => {
      const res = await onFinalize(mission, {
        technicianReport: input.technicianReport || undefined,
        completionPhoto: input.completionPhoto,
      });
      if (res.ok === true) closeDialog();
      else {
        setServerErrors(res.fieldErrors);
        setFinalizeError(res.error);
      }
    });
  };

  const uploadPhoto = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    setUploadError("");
    try {
      const res = await uploadToCloudinary(file, "sen_aura_pro_missions", "image");
      if (!res?.secure_url) throw new Error(res?.message);
      setPhotoUrl(res.secure_url);
    } catch (e: any) {
      setUploadError(e?.message || "La photo n'a pas pu être envoyée.");
    } finally {
      setUploading(false);
    }
  };

  return {
    closing,
    setClosing,
    report,
    setReport,
    photoUrl,
    setPhotoUrl,
    uploading,
    uploadError,
    finalizeError,
    form,
    closeDialog,
    finalize,
    uploadPhoto,
  };
}

export type MissionClosing = ReturnType<typeof useMissionClosing>;
