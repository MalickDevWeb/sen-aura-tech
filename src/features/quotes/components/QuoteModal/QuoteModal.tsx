/** Fenêtre de demande de devis en 4 étapes. */
import React from "react";
import { ArrowLeft, ArrowRight, LogIn, Send } from "lucide-react";
import { Button, Dialog, PriceDisplay } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { FormNotice, StepIndicator, SummaryList } from "@/shared/components/forms/FormBlocks";
import { QuoteSuccess } from "./QuoteSuccess";
import { STEPS, poleLabel, type QuoteModalProps } from "./constants";
import { QuoteStepContact, QuoteStepDetails, QuoteStepProject } from "./QuoteSteps";
import { useQuoteForm } from "./useQuoteForm";
import { sessionData } from "@/shared/shell";

/** Partenaire apporteur retenu par le serveur pour le devis créé (ligne du récapitulatif). */
const partnerRow = (quoteId: string) => {
  const name = sessionData.quotes.find((x) => x.id === quoteId)?.partnerName;
  return name ? [{ label: "Partenaire apporteur", value: name }] : [];
};

/**
 * Demande de devis en 4 étapes (projet → détails → contact → récapitulatif) dans un Dialog.
 * - Visiteur : la saisie est gardée en brouillon (store.saveQuoteDraft) puis la connexion
 *   est proposée ; App finalise l'envoi après authentification.
 * - Connecté : envoi via quotesApi.submit (POST /api/quotes/submit) ; succès affiché seulement si l'API confirme.
 * Validation : schémas partagés du contrat (les mêmes que ceux du serveur), étape par étape.
 */
export const QuoteModal: React.FC<QuoteModalProps> = ({
  isOpen,
  onClose,
  defaultPole = "SOLUTIONS_NUMERIQUES",
  defaultServiceTitle = "Développement Solution Sur-Mesure",
  onOpenAuthModal,
}) => {
  const nav = useSiteNav();
  const q = useQuoteForm({ isOpen, onClose, defaultPole, defaultServiceTitle, onOpenAuthModal });
  const {
    step,
    setStep,
    pole,
    serviceTitle,
    projectType,
    timeframe,
    selectedOptions,
    description,
    region,
    fullName,
    phone,
    email,
    isSubmitting,
    submitError,
    quoteCreated,
    handleClose,
    loggedIn,
    budgetFCFA,
    onSubmit,
  } = q;

  const summaryRows = [
    { label: "Pôle", value: poleLabel(pole) },
    { label: "Intitulé", value: serviceTitle },
    { label: "Nature du projet", value: projectType },
    { label: "Description", value: <span className="whitespace-pre-line font-normal">{description}</span> },
    ...(selectedOptions.length ? [{ label: "Options", value: selectedOptions.join(", ") }] : []),
    { label: "Budget indicatif", value: budgetFCFA ? <PriceDisplay amountFcfa={budgetFCFA} /> : "Non précisé" },
    { label: "Échéance", value: timeframe },
    { label: "Zone du projet", value: `${region}, Sénégal` },
    { label: "Contact", value: [fullName, phone ? `+221 ${phone}` : "", email].filter(Boolean).join(" · ") },
  ];

  return (
    <Dialog
      open={isOpen}
      onClose={handleClose}
      size="lg"
      title={quoteCreated ? undefined : "Demande de devis"}
      description={
        quoteCreated ? undefined : "Étude gratuite et sans engagement. Réponse de nos équipes sous 24 h ouvrées."
      }
      ariaLabel="Demande de devis envoyée"
    >
      {quoteCreated ? (
        <QuoteSuccess
          reference={quoteCreated}
          rows={[
            ...summaryRows.filter((r) =>
              ["Pôle", "Intitulé", "Échéance", "Budget indicatif"].includes(String(r.label)),
            ),
            ...partnerRow(quoteCreated),
          ]}
          onSeeQuotes={() => {
            handleClose();
            nav.navigate("dashboard");
          }}
          onClose={handleClose}
        />
      ) : (
        <form onSubmit={onSubmit} noValidate className="space-y-6">
          <StepIndicator steps={STEPS} current={step} />

          {step === 0 && <QuoteStepProject q={q} />}

          {step === 1 && <QuoteStepDetails q={q} />}

          {step === 2 && <QuoteStepContact q={q} />}

          {step === 3 && (
            <div className="space-y-4">
              <SummaryList rows={summaryRows} />
              {!loggedIn && (
                <FormNotice tone="warning">
                  Connectez-vous ou créez votre compte pour envoyer la demande : votre saisie sera transmise
                  automatiquement ensuite.
                </FormNotice>
              )}
              {submitError && <FormNotice tone="error">{submitError}</FormNotice>}
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-ink-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            {step > 0 ? (
              <Button
                variant="ghost"
                icon={<ArrowLeft className="h-4 w-4" />}
                onClick={() => setStep((s) => s - 1)}
                disabled={isSubmitting}
              >
                Retour
              </Button>
            ) : (
              <span className="hidden sm:block" />
            )}
            {step < STEPS.length - 1 ? (
              <Button type="submit" iconRight={<ArrowRight className="h-4 w-4" />}>
                Continuer
              </Button>
            ) : (
              <Button
                type="submit"
                variant="secondary"
                loading={isSubmitting}
                icon={loggedIn ? <Send className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
              >
                {isSubmitting ? "Envoi en cours…" : loggedIn ? "Envoyer ma demande" : "Se connecter et envoyer"}
              </Button>
            )}
          </div>
        </form>
      )}
    </Dialog>
  );
};
