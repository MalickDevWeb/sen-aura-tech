/**
 * Activation d'un profil professionnel (Vendeur, Prestataire, Formateur) sur le compte unique :
 * 1. choix du profil, 2. informations d'activité, 3. formule (prix réels de profilesConfig),
 * 4. confirmation. La demande est enregistrée via store.activateProfile (POST /api/profiles)
 * au statut « en attente de validation » : aucun paiement n'est encaissé ici.
 */
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Briefcase, CheckCircle2, GraduationCap, ShoppingBag } from "lucide-react";
import { store } from "@/shared/state/store";
import { ProfileType } from "@/services/api/contracts";
import { PROFILES_METADATA } from "@/config/profilesConfig";
import { Badge, Button, Dialog, Input, PriceDisplay, Select, Textarea, Notice } from "@/shared/ui";
import { PlanCard } from "@/shared/components/workspace/ProfileSubscriptionCard";

interface ActivateProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialProfile?: ProfileType;
  /** Conservé pour compatibilité ; les prix suivent la devise de l'en-tête */
  currency?: string;
  onSuccess?: (activatedProfile: ProfileType) => void;
}

type Step = 1 | 2 | 3 | 4;
const SELECTABLE: ProfileType[] = ["VENDEUR", "PROFESSIONAL", "FORMATEUR"];
const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  VENDEUR: ShoppingBag,
  PROFESSIONAL: Briefcase,
  FORMATEUR: GraduationCap,
};

const PROFESSIONS = [
  "Informaticien / Développeur / Expert IA",
  "Architecte & Ingénieur BTP",
  "Comptable & Expert-Comptable / Audit",
  "Consultant Stratégie & SI",
  "Électricien Bâtiment & Industriel",
  "Plombier & Installateur Sanitaire",
  "Designer UI/UX & Graphiste",
  "Juriste & Conseil Affaires",
  "Coach Professionnel & Formateur",
  "Énergie Solaire & Onduleurs",
  "Réseaux, Fibre & Vidéosurveillance",
  "Climatisation & Froid",
].map((p) => ({ value: p, label: p }));

const REGIONS = [
  "Dakar",
  "Thiès",
  "Saint-Louis",
  "Diourbel",
  "Kaolack",
  "Ziguinchor",
  "Tambacounda",
  "Fatick",
  "Kolda",
  "Matam",
  "Louga",
  "Sédhiou",
  "Kaffrine",
  "Kédougou",
].map((r) => ({ value: r, label: r }));

const PAYMENT_METHODS = [
  { id: "WAVE", label: "Wave" },
  { id: "ORANGE_MONEY", label: "Orange Money" },
  { id: "FREE_MONEY", label: "Free Money" },
  { id: "CARD", label: "Carte bancaire" },
] as const;

const STEP_TITLES: Record<Step, string> = {
  1: "Quel espace professionnel activer ?",
  2: "Votre activité",
  3: "Choisissez votre formule",
  4: "Demande envoyée",
};

export const ActivateProfileModal: React.FC<ActivateProfileModalProps> = ({
  isOpen,
  onClose,
  initialProfile,
  onSuccess,
}) => {
  const preset = initialProfile && SELECTABLE.includes(initialProfile) ? initialProfile : undefined;
  const [step, setStep] = useState<Step>(preset ? 2 : 1);
  const [selectedType, setSelectedType] = useState<ProfileType>(preset ?? "PROFESSIONAL");

  const [displayName, setDisplayName] = useState(store.currentUser.fullName || "");
  const [companyOrBoutiqueName, setCompanyOrBoutiqueName] = useState("");
  const [academyName, setAcademyName] = useState("");
  const [professionOrCategory, setProfessionOrCategory] = useState(PROFESSIONS[0].value);
  const [bioOrDescription, setBioOrDescription] = useState("");
  const [region, setRegion] = useState(store.currentUser.region || "Dakar");

  const [billingCycle, setBillingCycle] = useState<"MONTHLY" | "YEARLY">("MONTHLY");
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [isFreeTrialMode, setIsFreeTrialMode] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<(typeof PAYMENT_METHODS)[number]["id"]>("WAVE");
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");

  // onClose stable pour la Dialog (évite de réinitialiser le focus à chaque rendu du parent).
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const close = useCallback(() => {
    if (!isProcessing) onCloseRef.current();
  }, [isProcessing]);

  useEffect(() => {
    if (preset) {
      setSelectedType(preset);
      setStep(2);
    }
  }, [preset]);

  useEffect(() => {
    const plans = PROFILES_METADATA[selectedType]?.subscriptionPlans || [];
    setSelectedPlanId((plans.find((p) => p.popular) || plans[0])?.id || "");
  }, [selectedType]);

  const meta = PROFILES_METADATA[selectedType] || PROFILES_METADATA.PROFESSIONAL;
  const plan = meta.subscriptionPlans.find((p) => p.id === selectedPlanId) || meta.subscriptionPlans[0];
  const priceToPay = isFreeTrialMode ? 0 : billingCycle === "YEARLY" ? plan.priceYearlyFCFA : plan.priceMonthlyFCFA;

  const handleActivate = async () => {
    setIsProcessing(true);
    setError("");
    try {
      await store.activateProfile(
        selectedType,
        {
          displayName,
          companyOrBoutiqueName:
            selectedType === "VENDEUR" ? companyOrBoutiqueName || `Boutique ${displayName}` : undefined,
          academyName: selectedType === "FORMATEUR" ? academyName || `Academy ${displayName}` : undefined,
          professionOrCategory: selectedType === "PROFESSIONAL" ? professionOrCategory : undefined,
          bioOrDescription,
          region,
        },
        {
          planId: plan.id,
          planName: plan.name,
          billingCycle: isFreeTrialMode ? "MONTHLY" : billingCycle,
          priceFCFA: billingCycle === "YEARLY" && !isFreeTrialMode ? plan.priceYearlyFCFA : plan.priceMonthlyFCFA,
          paymentMethod: isFreeTrialMode ? "FREE" : paymentMethod,
          isTrial: isFreeTrialMode,
        },
      );
      setStep(4);
    } catch (e: any) {
      setError(e?.message || "La demande d'activation n'a pas pu être enregistrée.");
    } finally {
      setIsProcessing(false);
    }
  };

  const footer =
    step === 1 ? (
      <Button iconRight={<ArrowRight className="h-4 w-4" />} onClick={() => setStep(2)}>
        Continuer
      </Button>
    ) : step === 2 ? (
      <>
        <Button variant="ghost" icon={<ArrowLeft className="h-4 w-4" />} onClick={() => setStep(1)}>
          Retour
        </Button>
        <Button
          iconRight={<ArrowRight className="h-4 w-4" />}
          onClick={() => setStep(3)}
          disabled={!displayName.trim()}
        >
          Choisir la formule
        </Button>
      </>
    ) : step === 3 ? (
      <>
        <Button
          variant="ghost"
          icon={<ArrowLeft className="h-4 w-4" />}
          onClick={() => setStep(2)}
          disabled={isProcessing}
        >
          Retour
        </Button>
        <Button variant="secondary" loading={isProcessing} onClick={handleActivate}>
          {isFreeTrialMode ? `Demander l'essai de ${plan.trialDays || 30} jours` : "Envoyer ma demande"}
        </Button>
      </>
    ) : (
      <Button
        onClick={() => {
          onCloseRef.current();
          onSuccess?.(selectedType);
        }}
      >
        Retour à mon espace
      </Button>
    );

  return (
    <Dialog
      open={isOpen}
      onClose={close}
      size={step === 3 ? "xl" : "lg"}
      title={STEP_TITLES[step]}
      description={step < 4 ? `Étape ${step} sur 3 · un seul compte pour toutes vos activités` : undefined}
      footer={footer}
    >
      {error && (
        <Notice tone="error" className="mb-4">
          {error}
        </Notice>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {SELECTABLE.map((type) => {
              const m = PROFILES_METADATA[type];
              const Icon = ICONS[type];
              const selected = selectedType === type;
              const fromPrice = Math.min(...m.subscriptionPlans.map((p) => p.priceMonthlyFCFA));
              return (
                <button
                  key={type}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setSelectedType(type)}
                  className={`flex flex-col rounded-2xl border bg-white p-4 text-left shadow-card transition-shadow hover:shadow-raised ${selected ? "border-navy-900 ring-1 ring-navy-900" : "border-ink-100"}`}
                >
                  <span className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-100 text-gold-700">
                      <Icon className="h-5 w-5" />
                    </span>
                    {store.isProfileActive(type) && <Badge tone="success">Déjà actif</Badge>}
                  </span>
                  <span className="mt-3 text-[15px] font-bold text-navy-900">{m.title}</span>
                  <span className="mt-1 line-clamp-3 text-[13px] text-ink-600">{m.description}</span>
                  <span className="mt-3 border-t border-ink-100 pt-2 text-[13px] text-ink-600">
                    Dès <PriceDisplay amountFcfa={fromPrice} className="text-[14px]" /> / mois
                  </span>
                </button>
              );
            })}
          </div>
          <Notice tone="info">
            Chaque profil a son propre abonnement ; votre espace Client reste gratuit. Vous passez d'un espace à l'autre
            sans vous reconnecter.
          </Notice>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <p className="text-[14px] text-ink-600">
            Profil : <span className="font-semibold text-navy-900">{meta.title}</span> — {meta.subtitle}
          </p>
          <Input label="Nom affiché" required value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          {selectedType === "VENDEUR" && (
            <Input
              label="Nom de votre boutique"
              value={companyOrBoutiqueName}
              onChange={(e) => setCompanyOrBoutiqueName(e.target.value)}
              placeholder="Ex : Dakar Tech Express"
            />
          )}
          {selectedType === "FORMATEUR" && (
            <Input
              label="Nom de votre academy ou établissement"
              value={academyName}
              onChange={(e) => setAcademyName(e.target.value)}
              placeholder="Ex : Institut Numérique de Thiès"
            />
          )}
          {selectedType === "PROFESSIONAL" && (
            <Select
              label="Métier / spécialité"
              options={PROFESSIONS}
              value={professionOrCategory}
              onChange={(e) => setProfessionOrCategory(e.target.value)}
            />
          )}
          <Select label="Région" options={REGIONS} value={region} onChange={(e) => setRegion(e.target.value)} />
          <Textarea
            label="Présentation de votre activité"
            rows={3}
            value={bioOrDescription}
            onChange={(e) => setBioOrDescription(e.target.value)}
            placeholder="Vos prestations, votre expérience, les produits que vous distribuez…"
          />
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-gold-500 bg-gold-50 p-4">
            <input
              type="checkbox"
              checked={isFreeTrialMode}
              onChange={(e) => setIsFreeTrialMode(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-navy-900"
            />
            <span className="text-[14px] text-navy-900">
              <span className="font-semibold">Commencer par {plan.trialDays || 30} jours d'essai gratuit</span>
              <span className="block text-[13px] text-ink-600">
                Sans engagement : vous choisirez de payer la formule à la fin de l'essai.
              </span>
            </span>
          </label>

          {!isFreeTrialMode && (
            <div
              role="radiogroup"
              aria-label="Périodicité"
              className="inline-flex rounded-full border border-ink-200 p-1"
            >
              {(["MONTHLY", "YEARLY"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={billingCycle === c}
                  onClick={() => setBillingCycle(c)}
                  className={`h-8 rounded-full px-4 text-[13px] font-semibold ${billingCycle === c ? "bg-navy-900 text-on-strong" : "text-navy-900 hover:bg-ink-100"}`}
                >
                  {c === "MONTHLY" ? "Mensuel" : "Annuel"}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {meta.subscriptionPlans.map((p) => (
              <PlanCard
                key={p.id}
                plan={p}
                cycle={billingCycle}
                selected={selectedPlanId === p.id}
                onSelect={() => setSelectedPlanId(p.id)}
              />
            ))}
          </div>

          {!isFreeTrialMode && (
            <fieldset>
              <legend className="mb-1 text-[13px] font-semibold text-navy-900">Moyen de paiement prévu</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {PAYMENT_METHODS.map((m) => (
                  <label
                    key={m.id}
                    className={`flex cursor-pointer items-center justify-center rounded-xl border px-3 py-2.5 text-[13px] font-semibold ${paymentMethod === m.id ? "border-navy-900 bg-navy-50 text-navy-900" : "border-ink-200 text-ink-700 hover:bg-ink-50"}`}
                  >
                    <input
                      type="radio"
                      name="activation-payment"
                      value={m.id}
                      checked={paymentMethod === m.id}
                      onChange={() => setPaymentMethod(m.id)}
                      className="sr-only"
                    />
                    {m.label}
                  </label>
                ))}
              </div>
              <p className="mt-2 text-[12.5px] text-ink-600">
                Montant : <PriceDisplay amountFcfa={priceToPay} className="text-[13px]" /> /{" "}
                {billingCycle === "YEARLY" ? "an" : "mois"}. Aucun prélèvement n'est fait ici : l'équipe vous envoie les
                instructions de règlement puis active le profil.
              </p>
            </fieldset>
          )}
        </div>
      )}

      {step === 4 && (
        <div className="space-y-4 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-success-500/10 text-success-500">
            <CheckCircle2 className="h-7 w-7" />
          </span>
          <p className="text-[15px] text-navy-900">
            Votre demande de profil <span className="font-semibold">{meta.title}</span> ({plan.name}) est enregistrée.
          </p>
          <p className="text-[14px] text-ink-600">
            {isFreeTrialMode
              ? "L'essai gratuit démarre dès la validation par l'équipe SEN AURA TECH."
              : "L'équipe vous contacte pour le règlement, puis active votre profil."}{" "}
            Votre espace Client reste disponible en attendant.
          </p>
        </div>
      )}
    </Dialog>
  );
};
