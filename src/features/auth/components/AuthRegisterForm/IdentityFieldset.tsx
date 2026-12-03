import React from "react";
import { sanitizeSenegalPhoneInput, formatSenegalPhone } from "@/shared/utils/phoneValidator";
import { Input, PhoneInput } from "@/shared/ui/Form";
import { PhoneHint } from "../authShared";
import { invalidBorder, legendClass, stepClass } from "./constants";
import type { AuthRegisterFormState } from "./useAuthRegisterForm";

/** Étape 1 : identité et contact. */
export const IdentityFieldset: React.FC<{ f: AuthRegisterFormState }> = ({ f }) => {
  const {
    refs,
    fullName,
    setFullName,
    phone,
    setPhone,
    email,
    setEmail,
    fieldErrors,
    clearField,
    cleanDigits,
    carrierInfo,
  } = f;
  return (
    <fieldset>
      <legend className={legendClass}>
        <span className={stepClass} aria-hidden="true">
          1
        </span>
        Identité & contact
      </legend>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          ref={refs.fullName}
          name="fullName"
          label="Nom & prénom"
          required
          autoComplete="name"
          value={fullName}
          placeholder="Ex : Cheikh Diop"
          error={fieldErrors.fullName || undefined}
          className="sm:col-span-2"
          onChange={(e) => {
            setFullName(e.target.value);
            clearField("fullName");
          }}
        />
        <PhoneInput
          ref={refs.phone}
          name="phone"
          label="Téléphone"
          required
          value={phone}
          maxLength={12}
          error={fieldErrors.phone || undefined}
          hint={<PhoneHint digits={cleanDigits.length} carrier={carrierInfo} />}
          className={invalidBorder}
          onChange={(e) => {
            const rawDigits = sanitizeSenegalPhoneInput(e.target.value);
            setPhone(formatSenegalPhone(rawDigits));
            clearField("phone");
          }}
        />
        <Input
          ref={refs.email}
          name="email"
          type="email"
          label="Adresse e-mail"
          autoComplete="email"
          hint="Optionnel"
          value={email}
          placeholder="contact@exemple.sn"
          error={fieldErrors.email || undefined}
          onChange={(e) => {
            setEmail(e.target.value);
            clearField("email");
          }}
        />
      </div>
    </fieldset>
  );
};
