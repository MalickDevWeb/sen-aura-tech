import React from "react";
import { Send } from "lucide-react";
import { SocialPillsBar } from "@/shared/components/SocialCommunityPills";
import { formatSenegalPhone } from "@/shared/utils/phoneValidator";
import { Button, Dialog } from "@/shared/ui";
import { FormNotice, SuccessPanel } from "@/shared/components/forms/FormBlocks";
import { CvFormFields } from "./CvFormFields";
import { useCvSubmission } from "./useCvSubmission";

interface CvSubmissionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Dépôt de CV dans le vivier de talents : communityApi.submitCv (POST /api/community/cv-submission),
 * fichier PDF téléversé (envoi direct signé, réservé aux comptes connectés). Validation : cvSubmissionSchema (même schéma que le serveur).
 */
export const CvSubmissionModal: React.FC<CvSubmissionModalProps> = ({ isOpen, onClose }) => {
  const cv = useCvSubmission(onClose);
  const {
    fullName,
    phone,
    isSubmitting,
    submitError,
    uploadWarning,
    isSuccess,
    handleSubmit,
    handleReset,
    onDialogClose,
  } = cv;

  return (
    <Dialog
      open={isOpen}
      onClose={onDialogClose}
      size="lg"
      title={isSuccess ? undefined : "Déposer mon CV"}
      description={
        isSuccess ? undefined : "Rejoignez le vivier de talents SEN AURA TECH : emplois, stages et missions freelance."
      }
      ariaLabel="Profil enregistré"
    >
      {isSuccess ? (
        <div className="space-y-6 pt-2">
          <SuccessPanel title="Profil enregistré">
            Merci {fullName}. Votre profil a rejoint le vivier de compétences SEN AURA TECH ; nous vous contacterons au{" "}
            {formatSenegalPhone(phone)} dès qu'une opportunité correspond.
          </SuccessPanel>
          {uploadWarning && <FormNotice tone="warning">{uploadWarning}</FormNotice>}
          <div className="rounded-2xl border border-ink-100 bg-ink-50 p-4">
            <p className="mb-3 text-[13px] font-semibold text-navy-900">Suivez nos offres sur nos canaux officiels</p>
            <SocialPillsBar />
          </div>
          <div className="flex justify-end">
            <Button onClick={handleReset} data-autofocus>
              Fermer
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          <CvFormFields cv={cv} />

          {submitError && <FormNotice tone="error">{submitError}</FormNotice>}

          <div className="flex flex-col gap-3 border-t border-ink-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[12.5px] text-ink-500">Vos données servent uniquement au recrutement SEN AURA TECH.</p>
            <Button type="submit" variant="secondary" loading={isSubmitting} icon={<Send className="h-4 w-4" />}>
              {isSubmitting ? "Envoi en cours…" : "Envoyer mon profil"}
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
};
