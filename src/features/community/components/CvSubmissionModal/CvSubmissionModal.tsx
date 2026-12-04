import React from "react";
import { Send } from "lucide-react";
import { SocialPillsBar } from "@/shared/components/SocialCommunityPills";
import { formatSenegalPhone } from "@/shared/utils/phoneValidator";
import { Button, Dialog, Notice, Select } from "@/shared/ui";
import { FormNotice, SuccessPanel } from "@/shared/components/forms/FormBlocks";
import { CV_PURPOSE_LABELS, type CvPurpose } from "@/domains/contenu";
import { CvFormFields } from "./CvFormFields";
import { useCvSubmission, type CvTarget } from "./useCvSubmission";

interface CvSubmissionModalProps extends CvTarget {
  isOpen: boolean;
  onClose: () => void;
}

/** Objets proposés sans offre (la réponse à une offre passe par le bouton « Postuler » de l'offre). */
const PURPOSE_OPTIONS = (["CANDIDATURE_SPONTANEE", "BENEVOLAT", "PARTICIPATION"] as CvPurpose[]).map((value) => ({
  value,
  label: CV_PURPOSE_LABELS[value],
}));

const TITLES: Record<CvPurpose, string> = {
  CANDIDATURE_SPONTANEE: "Déposer mon CV",
  OFFRE: "Postuler",
  BENEVOLAT: "Proposer mon aide bénévole",
  PARTICIPATION: "Participer à l'équipe",
};

/**
 * Dépôt d'une candidature : vivier de talents, réponse à une offre publiée (`offer`), bénévolat ou participation
 * (`purpose`) — communityApi.submitCv (POST /api/community/cv-submission). Fichier PDF téléversé (envoi direct
 * signé par la route publique du recrutement, avec ou sans compte : uploadCv). Validation : cvSubmissionSchema (même schéma que le serveur).
 */
export const CvSubmissionModal: React.FC<CvSubmissionModalProps> = ({ isOpen, onClose, purpose, offer }) => {
  const cv = useCvSubmission(onClose, { purpose, offer });
  const { fullName, phone, isSubmitting, submitError, uploadProgress, isSuccess } = cv;
  const { handleSubmit, handleReset, onDialogClose, errors } = cv;
  const kind: CvPurpose = cv.offer ? "OFFRE" : cv.purpose;

  return (
    <Dialog
      open={isOpen}
      onClose={onDialogClose}
      size="lg"
      title={isSuccess ? undefined : cv.offer ? `Postuler : ${cv.offer.title}` : TITLES[kind]}
      description={
        isSuccess ? undefined : "Rejoignez SEN AURA TECH : emplois, stages, missions freelance, bénévolat et projets."
      }
      ariaLabel="Candidature enregistrée"
    >
      {isSuccess ? (
        <div className="space-y-6 pt-2">
          <SuccessPanel title="Candidature enregistrée">
            Merci {fullName}.{" "}
            {cv.offer
              ? `Votre candidature à « ${cv.offer.title} » est transmise à l'équipe`
              : "Votre profil est transmis à l'équipe SEN AURA TECH"}{" "}
            ; nous vous contacterons au {formatSenegalPhone(phone)} pour la suite.
          </SuccessPanel>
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
          {cv.offer ? (
            <Notice tone="info" title="Offre visée">
              {cv.offer.title} ({cv.offer.id})
            </Notice>
          ) : (
            <Select
              label="Vous souhaitez"
              name="purpose"
              value={cv.purpose}
              error={errors.purpose}
              options={PURPOSE_OPTIONS}
              onChange={(e) => cv.setPurpose(e.target.value as CvPurpose)}
            />
          )}
          <CvFormFields cv={cv} />

          {(submitError || errors.offerId) && <FormNotice tone="error">{submitError || errors.offerId}</FormNotice>}

          <div className="flex flex-col gap-3 border-t border-ink-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[12.5px] text-ink-500">Vos données servent uniquement au recrutement SEN AURA TECH.</p>
            <Button type="submit" variant="secondary" loading={isSubmitting} icon={<Send className="h-4 w-4" />}>
              {uploadProgress !== null
                ? `Envoi du CV… ${uploadProgress} %`
                : isSubmitting
                  ? "Envoi en cours…"
                  : "Envoyer ma candidature"}
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
};
