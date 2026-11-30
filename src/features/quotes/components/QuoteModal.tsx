import React, { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, LogIn, Send } from "lucide-react";
import { store } from "@/shared/state/store";
import { BRAND_CONFIG } from "@/config/constants";
import type { PoleType } from "@/services/api/contract/types";
import { quoteContactSchema, quoteDetailsSchema, quoteProjectSchema } from "@/services/api/contract/domains/quotes";
import { validate, type FieldErrors } from "@/shared/validation";
import { formatSenegalPhone, sanitizeSenegalPhoneInput } from "@/shared/utils/phoneValidator";
import { Button, Dialog, Input, PhoneInput, PriceDisplay, Select, Textarea } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { FormNotice, StepIndicator, SuccessPanel, SummaryList } from "@/shared/components/forms/FormBlocks";
import { useStableHandler } from "@/shared/hooks/useStableHandler";
import { sendQuoteRequest } from "../services/quoteSubmission";

interface QuoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultPole?: PoleType;
  defaultServiceTitle?: string;
  onOpenAuthModal?: () => void;
}

const POLES: { value: PoleType; label: string }[] = [
  { value: "SOLUTIONS_NUMERIQUES", label: "Solutions numériques & logiciels" },
  { value: "INFRASTRUCTURES_TECHNIQUES", label: "Infrastructures, solaire & réseaux" },
  { value: "CONSEIL", label: "Conseil, audit & cybersécurité" },
  { value: "ACADEMY", label: "Academy & formations certifiantes" },
  { value: "MARKETPLACE", label: "Marketplace & interventions d'experts" },
  { value: "BOUTIQUE", label: "Matériel & équipements pro" },
];

const POLE_OPTIONS_MAP: Record<PoleType, string[]> = {
  SOLUTIONS_NUMERIQUES: [
    "Application Web & Mobile",
    "Design UI/UX & Prototypes",
    "Paiements Wave / OM intégrés",
    "Intelligence Artificielle & Agents",
    "Hébergement Cloud Sécurisé",
    "Maintenance & Support 12 Mois",
  ],
  INFRASTRUCTURES_TECHNIQUES: [
    "Vidéosurveillance CCTV IP",
    "Kit Solaire Photovoltaïque",
    "Câblage Réseau & Baie de Brassage",
    "Contrôle d'Accès Biométrique",
    "Domotique & Objets Connectés",
    "Audit & Mise en Conformité",
  ],
  CONSEIL: [
    "Audit de Sécurité & Pentesting",
    "Schéma Directeur & Roadmap IT",
    "Assistance à Maîtrise d'Ouvrage (AMO)",
    "Transformation Digitale",
    "Accompagnement & Formation Équipes",
  ],
  ACADEMY: [
    "Formation Entreprise sur-mesure",
    "Certification Développeur Full-Stack",
    "Bootcamp IA & Automatisation",
    "Ateliers Pratiques sur Site",
    "Suivi Pédagogique Individuel",
  ],
  MARKETPLACE: [
    "Intervention Express (< 4h)",
    "Contrat d'Entretien Annuel",
    "Technicien Dédié sur Chantier",
    "Garantie Pièces & Main d'Œuvre",
  ],
  BOUTIQUE: [
    "Commande Groupée / Matériel Pro",
    "Livraison Express Partout au Sénégal",
    "Installation & Mise en Service",
    "Garantie Constructeur 12/24 Mois",
  ],
};

const PROJECT_TYPES = ["Création / Nouveau Projet", "Refonte & Évolution", "Maintenance & Audit", "Déploiement Clé en Main"];
const TIMEFRAMES = ["Urgent (< 1 semaine)", "Standard (1 à 2 semaines)", "Moyen terme (1 mois)", "Flexible"];
const STEPS = ["Projet", "Détails", "Contact", "Récapitulatif"];
const DEFAULT_TIMEFRAME = "Standard (1 à 2 semaines)";

/** Champs de chaque étape (pour ramener l'utilisateur à l'étape d'une erreur renvoyée par le serveur). */
const STEP_FIELDS: string[][] = [
  ["pole", "serviceTitle", "projectType", "description"],
  ["options", "budgetFCFA", "timeframe", "region"],
  ["userName", "userPhone", "userEmail"],
];
const STEP_SCHEMAS = [quoteProjectSchema, quoteDetailsSchema, quoteContactSchema] as const;

const isAuthenticated = () => Boolean(store.isLoggedIn && store.currentUser && store.currentUser.id !== "guest");
const poleLabel = (p: PoleType) => POLES.find((x) => x.value === p)?.label ?? p;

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
  const [step, setStep] = useState(0);
  const [pole, setPole] = useState<PoleType>(defaultPole);
  const [serviceTitle, setServiceTitle] = useState(defaultServiceTitle);
  const [projectType, setProjectType] = useState(PROJECT_TYPES[0]);
  const [timeframe, setTimeframe] = useState(DEFAULT_TIMEFRAME);
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  const [budget, setBudget] = useState("");
  const [description, setDescription] = useState("");
  const [region, setRegion] = useState("Dakar");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [quoteCreated, setQuoteCreated] = useState<string | null>(null);

  const handleClose = useStableHandler(onClose);

  // Ouverture : reprise du brouillon éventuel, sinon valeurs reçues ; coordonnées du compte.
  useEffect(() => {
    if (!isOpen) return;
    const user = store.currentUser;
    const draft = store.getQuoteDraft();
    const hasDraft = Boolean(draft && draft.serviceTitle);
    setPole((hasDraft && draft?.pole) || defaultPole);
    setServiceTitle((hasDraft && draft?.serviceTitle) || defaultServiceTitle);
    setDescription((hasDraft && draft?.description) || "");
    setBudget(hasDraft && draft?.budgetFCFA ? String(draft.budgetFCFA) : "");
    setRegion((hasDraft && draft?.region) || (isAuthenticated() && user.region) || "Dakar");
    setTimeframe((hasDraft && draft?.timeframe) || DEFAULT_TIMEFRAME);
    setSelectedOptions((hasDraft && draft?.options) || []);
    setFullName((hasDraft && draft?.userName) || (isAuthenticated() ? user.fullName || "" : ""));
    setPhone(formatSenegalPhone((hasDraft && draft?.userPhone) || (isAuthenticated() ? user.phone || "" : "")));
    setEmail((hasDraft && draft?.userEmail) || (isAuthenticated() ? user.email || "" : ""));
    setStep(0);
    setErrors({});
    setSubmitError(null);
    setQuoteCreated(null);
  }, [isOpen, defaultPole, defaultServiceTitle]);

  const loggedIn = isAuthenticated();
  const availableOptions = POLE_OPTIONS_MAP[pole] || POLE_OPTIONS_MAP.SOLUTIONS_NUMERIQUES;
  const budgetFCFA = budget && Number.isFinite(Number(budget)) ? Number(budget) : undefined;
  const values = {
    pole,
    serviceTitle,
    projectType,
    description,
    options: selectedOptions,
    budgetFCFA: budget,
    timeframe,
    region,
    userName: fullName,
    userPhone: phone,
    userEmail: email,
  };

  const toggleOption = (opt: string) =>
    setSelectedOptions((cur) => (cur.includes(opt) ? cur.filter((o) => o !== opt) : [...cur, opt]));

  /** Valide une étape avec le schéma du contrat ; focus sur le premier champ en erreur. */
  const validateStep = (s: number): boolean => {
    const res = validate(STEP_SCHEMAS[s], values);
    setErrors(res.errors);
    if (!res.ok) {
      const first = Object.keys(res.errors)[0];
      requestAnimationFrame(() => document.querySelector<HTMLElement>(`[name="${CSS.escape(first)}"]`)?.focus());
    }
    return res.ok;
  };

  const validateAll = () => {
    for (let s = 0; s < STEP_SCHEMAS.length; s++) {
      if (!validateStep(s)) {
        setStep(s);
        return null;
      }
    }
    return {
      ...validate(quoteProjectSchema, values).data!,
      ...validate(quoteDetailsSchema, values).data!,
      ...validate(quoteContactSchema, values).data!,
    };
  };

  const goNext = () => {
    if (validateStep(step)) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const submit = async () => {
    setSubmitError(null);
    const data = validateAll();
    if (!data) return;

    // Visiteur : on garde la saisie (validée), la connexion finalisera l'envoi.
    if (!isAuthenticated()) {
      store.saveQuoteDraft({ ...data, projectType: data.projectType } as Parameters<typeof store.saveQuoteDraft>[0]);
      handleClose();
      onOpenAuthModal?.();
      return;
    }

    setIsSubmitting(true);
    try {
      const outcome = await sendQuoteRequest(data);
      if (!outcome.ok) {
        if (outcome.fieldErrors && Object.keys(outcome.fieldErrors).length) {
          setErrors(outcome.fieldErrors);
          const firstField = Object.keys(outcome.fieldErrors)[0];
          const target = STEP_FIELDS.findIndex((fields) => fields.includes(firstField));
          if (target >= 0) setStep(target);
        }
        setSubmitError(outcome.error || "La demande n'a pas pu être enregistrée. Réessayez.");
        return;
      }
      setQuoteCreated(outcome.quote?.id ?? null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step < STEPS.length - 1) goNext();
    else void submit();
  };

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
      description={quoteCreated ? undefined : "Étude gratuite et sans engagement. Réponse de nos équipes sous 24 h ouvrées."}
      ariaLabel="Demande de devis envoyée"
    >
      {quoteCreated ? (
        <QuoteSuccess
          reference={quoteCreated}
          rows={summaryRows.filter((r) => ["Pôle", "Intitulé", "Échéance", "Budget indicatif"].includes(String(r.label)))}
          onSeeQuotes={() => {
            handleClose();
            nav.navigate("dashboard");
          }}
          onClose={handleClose}
        />
      ) : (
        <form onSubmit={onSubmit} noValidate className="space-y-6">
          <StepIndicator steps={STEPS} current={step} />

          {step === 0 && (
            <div className="space-y-4">
              <Select label="Pôle d'expertise" name="pole" required value={pole} error={errors.pole} options={POLES} onChange={(e) => {
                setPole(e.target.value as PoleType);
                setSelectedOptions([]);
              }} />
              <Input
                label="Intitulé du projet ou de la prestation"
                name="serviceTitle"
                maxLength={150}
                required
                value={serviceTitle}
                error={errors.serviceTitle}
                placeholder="Ex. : ERP de gestion de stock, installation solaire 10 kVA…"
                onChange={(e) => setServiceTitle(e.target.value)}
              />
              <Select label="Nature du projet" name="projectType" error={errors.projectType} value={projectType} options={PROJECT_TYPES.map((t) => ({ value: t, label: t }))} onChange={(e) => setProjectType(e.target.value)} />
              <Textarea
                label="Description du besoin"
                name="description"
                maxLength={3000}
                required
                rows={4}
                value={description}
                error={errors.description}
                placeholder="Fonctionnalités attendues, contraintes, existant…"
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <fieldset>
                <legend className="mb-2 text-[13px] font-semibold text-navy-900">
                  Options souhaitées <span className="font-normal text-ink-500">(plusieurs choix possibles)</span>
                </legend>
                <div className="flex flex-wrap gap-2">
                  {availableOptions.map((opt) => {
                    const on = selectedOptions.includes(opt);
                    return (
                      <button
                        key={opt}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggleOption(opt)}
                        className={`inline-flex min-h-9 items-center rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors ${
                          on ? "bg-navy-900 text-on-strong" : "border border-ink-200 bg-white text-navy-900 hover:bg-ink-100"
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Budget indicatif (FCFA)"
                  name="budgetFCFA"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={25000}
                  value={budget}
                  error={errors.budgetFCFA}
                  hint={budgetFCFA ? <PriceDisplay amountFcfa={budgetFCFA} className="font-semibold text-ink-600" /> : "Facultatif"}
                  placeholder="Ex. : 500000"
                  onChange={(e) => setBudget(e.target.value)}
                />
                <Select label="Échéance souhaitée" name="timeframe" error={errors.timeframe} value={timeframe} options={TIMEFRAMES.map((t) => ({ value: t, label: t }))} onChange={(e) => setTimeframe(e.target.value)} />
              </div>
              <Select
                label="Zone géographique du projet"
                name="region"
                error={errors.region}
                value={region}
                options={BRAND_CONFIG.regions.map((r) => ({ value: r, label: `${r} (Sénégal)` }))}
                onChange={(e) => setRegion(e.target.value)}
              />
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <FormNotice tone="info">
                {loggedIn
                  ? `Connecté en tant que ${store.currentUser.fullName || store.currentUser.phone} : la demande sera liée à votre compte.`
                  : "Vous pourrez vous connecter ou créer votre compte à la dernière étape ; votre saisie est conservée."}
              </FormNotice>
              <Input label="Nom complet" name="userName" maxLength={80} required autoComplete="name" value={fullName} error={errors.userName} onChange={(e) => setFullName(e.target.value)} />
              <div className="grid gap-4 sm:grid-cols-2">
                <PhoneInput
                  label="Téléphone / WhatsApp"
                  name="userPhone"
                  required
                  value={phone}
                  error={errors.userPhone}
                  onChange={(e) => setPhone(formatSenegalPhone(sanitizeSenegalPhoneInput(e.target.value)))}
                />
                <Input
                  label="E-mail"
                  name="userEmail"
                  type="email"
                  autoComplete="email"
                  value={email}
                  error={errors.userEmail}
                  hint="Facultatif"
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <SummaryList rows={summaryRows} />
              {!loggedIn && (
                <FormNotice tone="warning">
                  Connectez-vous ou créez votre compte pour envoyer la demande : votre saisie sera transmise automatiquement ensuite.
                </FormNotice>
              )}
              {submitError && <FormNotice tone="error">{submitError}</FormNotice>}
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-ink-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            {step > 0 ? (
              <Button variant="ghost" icon={<ArrowLeft className="h-4 w-4" />} onClick={() => setStep((s) => s - 1)} disabled={isSubmitting}>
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

/** État de succès, affiché dans la même fenêtre une fois la demande enregistrée par l'API. */
const QuoteSuccess: React.FC<{ reference: string; rows: { label: React.ReactNode; value: React.ReactNode }[]; onSeeQuotes: () => void; onClose: () => void }> = ({
  reference,
  rows,
  onSeeQuotes,
  onClose,
}) => (
  <div className="space-y-6 pt-2">
    <SuccessPanel title="Demande de devis envoyée">
      Référence <strong className="font-bold text-navy-900">{reference}</strong>. Nos équipes étudient votre besoin et reviennent vers vous rapidement.
    </SuccessPanel>
    <SummaryList rows={rows} />
    <FormNotice tone="info">
      Réponse sous 24 h ouvrées. Le devis PDF officiel sera disponible dans votre espace client après validation.
    </FormNotice>
    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button variant="ghost" onClick={onClose}>
        Fermer
      </Button>
      <Button onClick={onSeeQuotes} data-autofocus>
        Voir mes devis
      </Button>
    </div>
  </div>
);
