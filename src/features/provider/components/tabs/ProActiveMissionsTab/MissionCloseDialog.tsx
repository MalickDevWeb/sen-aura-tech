import React from "react";
import { CheckCircle2, ImagePlus, X } from "lucide-react";
import Image from "next/image";
import { Button, Dialog, PriceDisplay, Textarea, buttonClass, Notice } from "@/shared/ui";
import type { MissionClosing } from "./useMissionClosing";

interface MissionCloseDialogProps {
  state: MissionClosing;
  actionLoading: string | null;
}

/** Boîte de clôture : montant, rapport de fin de travaux et photo facultative. */
export const MissionCloseDialog: React.FC<MissionCloseDialogProps> = ({ state, actionLoading }) => {
  const { closing, closeDialog, uploading, finalize, finalizeError, report, setReport, form } = state;
  const { photoUrl, setPhotoUrl, uploadPhoto, uploadError } = state;
  return (
    <Dialog
      open={!!closing}
      onClose={closeDialog}
      title="Clôturer l'intervention"
      description={closing ? `${closing.title} — ${closing.clientName || ""}` : undefined}
      footer={
        closing && (
          <>
            <Button variant="ghost" onClick={closeDialog}>
              Annuler
            </Button>
            <Button
              variant="secondary"
              icon={<CheckCircle2 className="h-4 w-4" />}
              loading={actionLoading === closing.id}
              disabled={uploading}
              onClick={() => void finalize(closing)}
            >
              Valider la fin des travaux
            </Button>
          </>
        )
      }
    >
      {closing && (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-2xl bg-ink-50 px-4 py-3 text-[14px]">
            <span className="text-ink-600">Montant de l'intervention</span>
            <PriceDisplay amountFcfa={closing.rewardFCFA} />
          </div>
          {finalizeError && <Notice tone="error">{finalizeError}</Notice>}
          <Textarea
            label="Rapport de fin de travaux"
            name="technicianReport"
            rows={4}
            value={report}
            error={form.errors.technicianReport}
            onChange={(e) => {
              setReport(e.target.value);
              form.clearError("technicianReport");
            }}
            maxLength={3000}
            placeholder="Travaux réalisés, tests effectués, observations pour le client…"
          />
          <div>
            <p className="mb-1 text-[13px] font-semibold text-navy-900">Photo de fin de chantier (facultatif)</p>
            {photoUrl ? (
              <div className="relative inline-block">
                <Image
                  src={photoUrl}
                  alt="Photo de fin de chantier"
                  width={160}
                  height={120}
                  unoptimized
                  className="h-[120px] w-[160px] rounded-xl object-cover"
                />
                <button
                  type="button"
                  onClick={() => setPhotoUrl("")}
                  aria-label="Retirer la photo"
                  className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white text-ink-600 shadow-card hover:text-danger-500"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label
                className={buttonClass(
                  "outline",
                  "sm",
                  `cursor-pointer ${uploading ? "pointer-events-none opacity-60" : ""}`,
                )}
              >
                <ImagePlus className="h-4 w-4" />
                {uploading ? "Envoi en cours…" : "Ajouter une photo"}
                <input
                  type="file"
                  name="completionPhoto"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => uploadPhoto(e.target.files?.[0])}
                  disabled={uploading}
                />
              </label>
            )}
            {(uploadError || form.errors.completionPhoto) && (
              <Notice tone="error" className="mt-2">
                {uploadError || form.errors.completionPhoto}
              </Notice>
            )}
          </div>
        </div>
      )}
    </Dialog>
  );
};
