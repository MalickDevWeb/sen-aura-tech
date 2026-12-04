import React, { useId } from "react";
import { AlertTriangle, ArrowLeft, ArrowRight, Check, Send } from "lucide-react";
import { AmbassadorApplicationDTO } from "@/services/api/contracts";
import { Button, Dialog } from "@/shared/ui";
import { APPLICATION_STEPS, useAmbassadorApplication } from "./hooks/useAmbassadorApplication";
import { ApplicationStep1 } from "./components/ApplicationStep1";
import { ApplicationStep2 } from "./components/ApplicationStep2";
import { ApplicationStep3 } from "./components/ApplicationStep3";
import { ApplicationStep4 } from "./components/ApplicationStep4";
import { ApplicationSuccess } from "./components/ApplicationSuccess";
import { ApplicationPhoto } from "./components/ApplicationPhoto";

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

/** Indicateur d'étapes du formulaire de candidature. */
const StepIndicator: React.FC<{ step: number }> = ({ step }) => (
  <ol className="grid grid-cols-4 gap-2" aria-label="Étapes de la candidature">
    {APPLICATION_STEPS.map((label, i) => {
      const n = i + 1;
      const done = n < step;
      const current = n === step;
      return (
        <li
          key={label}
          aria-current={current ? "step" : undefined}
          className="flex flex-col items-center gap-1.5 text-center"
        >
          <span className="flex w-full items-center">
            <span
              className={`h-0.5 flex-1 ${i === 0 ? "invisible" : done || current ? "bg-navy-900" : "bg-ink-200"}`}
            />
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] font-bold ${
                done
                  ? "bg-navy-900 text-on-strong"
                  : current
                    ? "bg-gold-500 text-navy-950 ring-4 ring-gold-100"
                    : "bg-ink-100 text-ink-500"
              }`}
            >
              {done ? <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" /> : n}
            </span>
            <span
              className={`h-0.5 flex-1 ${i === APPLICATION_STEPS.length - 1 ? "invisible" : done ? "bg-navy-900" : "bg-ink-200"}`}
            />
          </span>
          <span className={`text-[12px] ${current ? "font-bold text-navy-900" : "font-medium text-ink-500"}`}>
            {label}
            {done && <span className="sr-only"> (terminée)</span>}
          </span>
        </li>
      );
    })}
  </ol>
);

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
  } = useAmbassadorApplication(onSuccess);

  const close = () => {
    // Après un envoi réussi, la prochaine ouverture repart d'un formulaire vierge ; sinon on garde le brouillon.
    if (submittedApp) reset();
    onClose();
  };

  const isLast = step === APPLICATION_STEPS.length;

  if (submittedApp) {
    return (
      <Dialog
        open={isOpen}
        onClose={close}
        size="md"
        title="Candidature envoyée"
        footer={
          <Button onClick={close} data-autofocus>
            Fermer
          </Button>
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
      description={`Étape ${step} sur ${APPLICATION_STEPS.length} — ${STEP_INTRO[step - 1]}`}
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
        {step === 1 && <ApplicationStep1 formData={formData} errors={errors} update={update} />}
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
