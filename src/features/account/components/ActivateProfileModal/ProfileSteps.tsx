import React from "react";
import { sessionActions } from "@/shared/shell";
import { CheckCircle2 } from "lucide-react";
import { PROFILES_METADATA } from "@/config/profilesConfig";
import { isRoleAvailable, useSystemConfig } from "@/config/system-config";
import { Badge, Input, PriceDisplay, Select, Textarea, Notice } from "@/shared/ui";
import { PaymentStep } from "@/shared/components/payment";
import { operatorOf } from "@/shared/components/workspace/subscription";
import { isTrialRequest } from "@/services/api/contract/domains/abonnements";
import { ICONS, PROFESSIONS, REGIONS, SELECTABLE } from "./constants";
import type { ActivateProfileState } from "./useActivateProfile";

/** Étape 1 : choix du profil professionnel. */
export const StepChooseProfile: React.FC<{ a: ActivateProfileState }> = ({
  a: { selectedType, setSelectedType, allPlans },
}) => {
  const config = useSystemConfig();
  const selectable = SELECTABLE.filter((type) => isRoleAvailable(config, type));
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {selectable.map((type) => {
          const m = PROFILES_METADATA[type];
          const Icon = ICONS[type];
          const selected = selectedType === type;
          // Prix d'appel : plus petite formule du catalogue servi par le serveur.
          const prices = allPlans.filter((p) => p.profileType === type).map((p) => p.priceMonthlyFCFA);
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
                {sessionActions.isProfileActive(type) && <Badge tone="success">Déjà actif</Badge>}
              </span>
              <span className="mt-3 text-[15px] font-bold text-navy-900">{m.title}</span>
              <span className="mt-1 line-clamp-3 text-[13px] text-ink-600">{m.description}</span>
              {prices.length > 0 && (
                <span className="mt-3 border-t border-ink-100 pt-2 text-[13px] text-ink-600">
                  Dès <PriceDisplay amountFcfa={Math.min(...prices)} className="text-[14px]" /> / mois
                </span>
              )}
            </button>
          );
        })}
      </div>
      <Notice tone="info">
        Chaque profil a son propre abonnement ; votre espace Client reste gratuit. Vous passez d'un espace à l'autre
        sans vous reconnecter.
      </Notice>
    </div>
  );
};

/** Étape 2 : informations d'activité. */
export const StepActivity: React.FC<{ a: ActivateProfileState }> = ({ a }) => {
  const { meta, selectedType, displayName, setDisplayName, companyOrBoutiqueName, setCompanyOrBoutiqueName } = a;
  const { academyName, setAcademyName, professionOrCategory, setProfessionOrCategory, region, setRegion } = a;
  const { bioOrDescription, setBioOrDescription } = a;
  return (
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
  );
};

/** Étape 4 : demande enregistrée. */
export const StepDone: React.FC<{ a: ActivateProfileState }> = ({ a: { meta, plan, created } }) => {
  const trial = !!created && isTrialRequest(created);
  const payable = !!created && created.status === "PENDING_PAYMENT" && created.price_fcfa > 0;
  return (
    <div className="space-y-4 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-success-500/10 text-success-500">
        <CheckCircle2 className="h-7 w-7" />
      </span>
      <p className="text-[15px] text-navy-900">
        Votre demande de profil <span className="font-semibold">{meta.title}</span>
        {plan ? ` (${plan.name})` : ""} est enregistrée.
      </p>
      <p className="text-[14px] text-ink-600">
        {trial
          ? "Essai gratuit en attente de validation : il démarre dès que l'équipe SEN AURA TECH valide votre profil."
          : payable
            ? "Réglez la formule par Wave ou Orange Money ; l'équipe SEN AURA TECH valide ensuite votre profil."
            : "L'équipe SEN AURA TECH valide votre profil."}{" "}
        Votre espace Client reste disponible en attendant.
      </p>
      {payable && created && (
        <PaymentStep
          purpose="SUBSCRIPTION"
          reference={created.id}
          amountFCFA={created.price_fcfa}
          defaultMethod={operatorOf(created.payment_method)}
          className="mx-auto w-full max-w-md text-left"
        />
      )}
    </div>
  );
};
