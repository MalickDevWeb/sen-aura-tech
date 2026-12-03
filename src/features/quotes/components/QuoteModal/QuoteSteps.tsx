import React from "react";
import { store } from "@/shared/state/store";
import { BRAND_CONFIG } from "@/config/constants";
import type { PoleType } from "@/services/api/contract/types";
import { formatSenegalPhone, sanitizeSenegalPhoneInput } from "@/shared/utils/phoneValidator";
import { Input, PhoneInput, PriceDisplay, Select, Textarea } from "@/shared/ui";
import { FormNotice } from "@/shared/components/forms/FormBlocks";
import { POLES, PROJECT_TYPES, TIMEFRAMES } from "./constants";
import type { QuoteFormState } from "./useQuoteForm";

/** Étape 1 : pôle, intitulé, nature et description du projet. */
export const QuoteStepProject: React.FC<{ q: QuoteFormState }> = ({ q }) => {
  const {
    pole,
    setPole,
    setSelectedOptions,
    serviceTitle,
    setServiceTitle,
    projectType,
    setProjectType,
    description,
    setDescription,
    errors,
  } = q;
  return (
    <div className="space-y-4">
      <Select
        label="Pôle d'expertise"
        name="pole"
        required
        value={pole}
        error={errors.pole}
        options={POLES}
        onChange={(e) => {
          setPole(e.target.value as PoleType);
          setSelectedOptions([]);
        }}
      />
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
      <Select
        label="Nature du projet"
        name="projectType"
        error={errors.projectType}
        value={projectType}
        options={PROJECT_TYPES.map((t) => ({ value: t, label: t }))}
        onChange={(e) => setProjectType(e.target.value)}
      />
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
  );
};

/** Étape 2 : options, budget, échéance et zone du projet. */
export const QuoteStepDetails: React.FC<{ q: QuoteFormState }> = ({ q }) => {
  const {
    availableOptions,
    selectedOptions,
    toggleOption,
    budget,
    setBudget,
    budgetFCFA,
    timeframe,
    setTimeframe,
    region,
    setRegion,
    errors,
  } = q;
  return (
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
          hint={
            budgetFCFA ? <PriceDisplay amountFcfa={budgetFCFA} className="font-semibold text-ink-600" /> : "Facultatif"
          }
          placeholder="Ex. : 500000"
          onChange={(e) => setBudget(e.target.value)}
        />
        <Select
          label="Échéance souhaitée"
          name="timeframe"
          error={errors.timeframe}
          value={timeframe}
          options={TIMEFRAMES.map((t) => ({ value: t, label: t }))}
          onChange={(e) => setTimeframe(e.target.value)}
        />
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
  );
};

/** Étape 3 : coordonnées du demandeur. */
export const QuoteStepContact: React.FC<{ q: QuoteFormState }> = ({ q }) => {
  const { loggedIn, fullName, setFullName, phone, setPhone, email, setEmail, errors } = q;
  return (
    <div className="space-y-4">
      <FormNotice tone="info">
        {loggedIn
          ? `Connecté en tant que ${store.currentUser.fullName || store.currentUser.phone} : la demande sera liée à votre compte.`
          : "Vous pourrez vous connecter ou créer votre compte à la dernière étape ; votre saisie est conservée."}
      </FormNotice>
      <Input
        label="Nom complet"
        name="userName"
        maxLength={80}
        required
        autoComplete="name"
        value={fullName}
        error={errors.userName}
        onChange={(e) => setFullName(e.target.value)}
      />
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
  );
};
