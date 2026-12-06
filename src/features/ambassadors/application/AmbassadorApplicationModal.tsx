import React, { useId } from "react";
import { AlertTriangle, ArrowLeft, ArrowRight, ListChecks, Send } from "lucide-react";
import { AmbassadorApplicationDTO } from "@/services/api/contracts";
import { Button, Dialog } from "@/shared/ui";
import { useSiteNav } from "@/shared/shell";
import { APPLICATION_STEPS, useAmbassadorApplication } from "./hooks/useAmbassadorApplication";
import { ApplicationStep1 } from "./components/ApplicationStep1";
import { ApplicationStep2 } from "./components/ApplicationStep2";
import { ApplicationStep3 } from "./components/ApplicationStep3";
import { ApplicationStep4 } from "./components/ApplicationStep4";
import { ApplicationSuccess } from "./components/ApplicationSuccess";
import { ApplicationPhoto } from "./components/ApplicationPhoto";
import { StepIndicator } from "./components/StepIndicator";

interface AmbassadorApplicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (app: AmbassadorApplicationDTO) => void;
}

const STEP_INTRO = [
  "Vos coordonnées pour vous recontacter.",
  "Votre parcours et vos compétences clés.",
  "Les secteurs où vous avez des contacts.",
  "Vos canaux de communication et votre motivation.",
];

/** Candidature au Programme Ambassadeurs : assistant en 4 étapes dans la fenêtre partagée. */
export const AmbassadorApplicationModal: React.FC<AmbassadorApplicationModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const formId = useId();
  const {
    step,
    goNext,
    goBack,
    isSubmitting,
    submittedApp,
    submitError,
    formData,
    update,
    errors,
    skillInput,
    setSkillInput,
    handleDomainToggle,
    handleAddSkill,
    handleRemoveSkill,
    handleSubmit,
    reset,
    account,
    withAccount,
    resume,
  } = useAmbassadorApplication(onSuccess);
  const { navigate } = useSiteNav();

  const close = () => {
    // Après un envoi réussi, la prochaine ouverture repart d'un formulaire vierge ; sinon on garde le brouillon.
    if (submittedApp) reset();
    onClose();
  };

  // Compte à finir après un premier envoi (numéro déjà inscrit…) : l'étape 1 envoie directement.
  const isLast = step === APPLICATION_STEPS.length || (step === 1 && resume);
  // Candidature liée à un compte : on peut la suivre depuis l'espace client.
  const track = () => {
    close();
    navigate("dashboard");
  };

  if (submittedApp) {
    return (
      <Dialog
        open={isOpen}
        onClose={close}
        size="md"
        title="Candidature envoyée"
        footer={
          account.isLoggedIn ? (
            <>
              <Button variant="ghost" onClick={close}>
                Fermer
              </Button>
              <Button onClick={track} icon={<ListChecks className="h-4 w-4" />} data-autofocus>
                Suivre ma candidature
              </Button>
            </>
          ) : (
            <Button onClick={close} data-autofocus>
              Fermer
            </Button>
          )
        }
      >
        <ApplicationSuccess submittedApp={submittedApp} />
      </Dialog>
    );
  }

  return (
    <Dialog
      open={isOpen}
      onClose={close}
      size="lg"
      title="Devenir ambassadeur SEN AURA TECH"
      description={`Étape ${step} sur ${APPLICATION_STEPS.length} — ${
        step === 1 && withAccount && account.needsAccount
          ? "Vos coordonnées et le code PIN de votre compte."
          : STEP_INTRO[step - 1]
      }`}
      footer={
        <>
          {step > 1 && (
            <Button variant="ghost" onClick={goBack} icon={<ArrowLeft className="h-4 w-4" />} disabled={isSubmitting}>
              Retour
            </Button>
          )}
          {isLast ? (
            <Button
              type="submit"
              form={formId}
              variant="secondary"
              loading={isSubmitting}
              icon={<Send className="h-4 w-4" />}
            >
              Envoyer ma candidature
            </Button>
          ) : (
            <Button type="submit" form={formId} iconRight={<ArrowRight className="h-4 w-4" />}>
              Continuer
            </Button>
          )}
        </>
      }
    >
      {step === 1 && <ApplicationPhoto />}
      <StepIndicator step={step} />

      {submitError && (
        <p
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-xl border border-danger-500/30 bg-danger-500/10 p-3.5 text-[13.5px] text-navy-900"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger-500" aria-hidden="true" />
          {submitError}
        </p>
      )}

      <form
        id={formId}
        noValidate
        className="mt-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (isLast) handleSubmit();
          else goNext();
        }}
      >
        {step === 1 && (
          <ApplicationStep1
            formData={formData}
            errors={errors}
            update={update}
            account={account}
            withAccount={withAccount}
          />
        )}
        {step === 2 && (
          <ApplicationStep2
            formData={formData}
            errors={errors}
            update={update}
            skillInput={skillInput}
            setSkillInput={setSkillInput}
            handleAddSkill={handleAddSkill}
            handleRemoveSkill={handleRemoveSkill}
          />
        )}
        {step === 3 && <ApplicationStep3 formData={formData} errors={errors} handleDomainToggle={handleDomainToggle} />}
        {step === 4 && <ApplicationStep4 formData={formData} errors={errors} update={update} />}
      </form>
    </Dialog>
  );
};
