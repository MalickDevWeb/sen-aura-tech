import type React from "react";
import { useEffect, useRef, useState } from "react";
import type { UserRole } from "@/services/api/contracts";
import { isRoleRegistrationOpen, useSystemConfig } from "@/config/system-config";
import { sanitizeSenegalPhoneInput, detectSenegalCarrier } from "@/shared/utils/phoneValidator";
import { authRegisterSchema, validateWithZod } from "@/shared/utils/validationSchemas";
import { toLocalPhone } from "../authPrefill";
import { FIELD_ORDER } from "./constants";
import { submitAuthRegistration } from "./submitRegistration";
import type { AuthRegisterFormProps } from "./types";

/** État, validation et envoi du formulaire de création de compte. */
export function useAuthRegisterForm({
  onSuccess,
  onClose,
  setError,
  error,
  onShowProRegisteredModal,
  prefill,
}: Omit<AuthRegisterFormProps, "switchToLogin">) {
  const config = useSystemConfig();
  const [phone, setPhone] = useState(toLocalPhone(prefill?.phone));
  const [email, setEmail] = useState(prefill?.email ?? "");
  const [fullName, setFullName] = useState(prefill?.fullName ?? "");
  const initialRole = prefill?.role ?? "CLIENT";
  const [selectedRole, setSelectedRole] = useState<UserRole>(
    isRoleRegistrationOpen(config, initialRole) ? initialRole : "CLIENT",
  );
  useEffect(() => {
    if (!isRoleRegistrationOpen(config, selectedRole)) {
      setSelectedRole("CLIENT");
    }
  }, [config, selectedRole]);
  const [region, setRegion] = useState("Dakar");
  const [activateFreeTrial] = useState(true);
  // PIN déjà choisi à la connexion : seule la confirmation reste à saisir
  const [pin, setPin] = useState(prefill?.pin ?? "");
  const [confirmPin, setConfirmPin] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const refs = {
    fullName: useRef<HTMLInputElement>(null),
    phone: useRef<HTMLInputElement>(null),
    email: useRef<HTMLInputElement>(null),
    pin: useRef<HTMLInputElement>(null),
    confirmPin: useRef<HTMLInputElement>(null),
  };
  // Curseur directement sur le premier champ encore vide (souvent : la confirmation du PIN)
  useEffect(() => {
    const firstEmpty = !fullName.trim()
      ? refs.fullName
      : !phone.trim()
        ? refs.phone
        : !pin
          ? refs.pin
          : refs.confirmPin;
    const t = window.setTimeout(() => firstEmpty.current?.focus({ preventScroll: true }), 120);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- uniquement à l'ouverture du formulaire
  }, []);

  const focusFirstInvalid = (errors: Record<string, string>) => {
    const first = FIELD_ORDER.find((k) => errors[k]);
    if (first) refs[first].current?.focus();
  };
  const clearField = (key: string) => {
    if (fieldErrors[key]) setFieldErrors((prev) => ({ ...prev, [key]: "" }));
    if (error) setError("");
  };

  const cleanDigits = sanitizeSenegalPhoneInput(phone);
  const carrierInfo = detectSenegalCarrier(cleanDigits);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    const validation = validateWithZod(authRegisterSchema, {
      fullName: fullName.trim(),
      phone,
      email: email.trim(),
      pin,
      confirmPin,
      role: selectedRole,
      region,
    });

    if (!validation.success) {
      setFieldErrors(validation.errors);
      setError(validation.firstError);
      focusFirstInvalid(validation.errors);
      return;
    }

    setIsSubmitting(true);
    await submitAuthRegistration({
      phone,
      email,
      fullName,
      pin,
      selectedRole,
      region,
      activateFreeTrial,
      setError,
      setFieldErrors,
      setIsSubmitting,
      focusField: (field) => refs[field].current?.focus(),
      onSuccess,
      onClose,
      onShowProRegisteredModal,
    });
  };

  return {
    phone,
    setPhone,
    email,
    setEmail,
    fullName,
    setFullName,
    selectedRole,
    setSelectedRole,
    region,
    setRegion,
    pin,
    setPin,
    confirmPin,
    setConfirmPin,
    fieldErrors,
    isSubmitting,
    refs,
    clearField,
    cleanDigits,
    carrierInfo,
    handleSubmit,
  };
}

export type AuthRegisterFormState = ReturnType<typeof useAuthRegisterForm>;
