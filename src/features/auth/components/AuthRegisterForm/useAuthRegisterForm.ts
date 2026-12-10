import type React from "react";
import { sessionActions } from "@/shared/shell";
import { useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import type { UserRole } from "@/services/api/contracts";
import { isRoleRegistrationOpen, useSystemConfig } from "@/config/system-config";
import { SecurityPinService } from "../../services/securityPinService";
import { sanitizeSenegalPhoneInput, detectSenegalCarrier } from "@/shared/utils/phoneValidator";
import { authRegisterSchema, validateWithZod } from "@/shared/utils/validationSchemas";
import { AUTH_CONFETTI_COLORS } from "../authShared";
import { loginExistingAccount } from "./helpers";
import { toLocalPhone } from "../authPrefill";
import { FIELD_ORDER } from "./constants";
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
    const cleanPhone = sanitizeSenegalPhoneInput(phone);
    const cleanEmail = email.trim();

    try {
      const uniqueness = await SecurityPinService.checkUniqueness({
        phone: cleanPhone,
        email: cleanEmail || undefined,
      });
      if (!uniqueness.available) {
        if (uniqueness.isPhoneTaken) {
          const authRes = await SecurityPinService.authenticate(cleanPhone, pin);
          if (!authRes.success) {
            setFieldErrors((prev) => ({ ...prev, pin: "Code PIN incorrect." }));
            setError("Ce numéro est déjà inscrit. Le Code PIN saisi est incorrect (mot de passe invalide).");
            refs.pin.current?.focus();
            setIsSubmitting(false);
            return;
          }
          await loginExistingAccount(authRes.account!, phone, pin, {
            fullName: fullName.trim(),
            role: selectedRole,
            region,
          });
          setIsSubmitting(false);
          if (onSuccess) onSuccess();
          onClose();
          return;
        } else if (uniqueness.isEmailTaken) {
          setFieldErrors((prev) => ({ ...prev, email: "Cette adresse email est déjà enregistrée." }));
          setError("Cette adresse email est déjà enregistrée. Veuillez utiliser une autre adresse email.");
          refs.email.current?.focus();
        } else {
          setError(uniqueness.error || "Un compte avec ces identifiants existe déjà.");
        }
        setIsSubmitting(false);
        return;
      }

      const cleanName = fullName.trim();
      if (!cleanName) {
        // Le nom est obligatoire : on n'invente jamais d'identité
        setFieldErrors({ fullName: "Indiquez votre nom et prénom." });
        refs.fullName.current?.focus();
        setIsSubmitting(false);
        return;
      }
      const isPro = selectedRole === "PROFESSIONAL" || selectedRole === "FORMATEUR" || selectedRole === "VENDEUR";
      const willActivateTrial = isPro && activateFreeTrial;

      const regRes = await SecurityPinService.registerAccount({
        phone: cleanPhone,
        email: cleanEmail || undefined,
        fullName: cleanName,
        pin,
        role: selectedRole,
        region,
        activateFreeTrial: willActivateTrial,
      });

      if (!regRes.success) {
        setError(regRes.error || "Erreur lors de l'enregistrement du compte.");
        setIsSubmitting(false);
        return;
      }

      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 }, colors: AUTH_CONFETTI_COLORS });
      // Attendre la session (et l'annonce du rôle) avant `onSuccess` : sinon l'annonce, arrivée après, ramenait
      // au tableau de bord une inscription demandée depuis une page (réservation, devis…).
      await sessionActions.loginWithPhone(
        phone,
        cleanName,
        selectedRole,
        region,
        pin,
        regRes.account?.proStatus,
        regRes.account?.trialExpiresAt,
        regRes.account?.proApproved,
        regRes.account?.id,
        regRes.account?.email || cleanEmail || undefined,
      );
      setIsSubmitting(false);

      if (isPro) {
        onShowProRegisteredModal({
          isOpen: true,
          phone: cleanPhone,
          fullName: cleanName,
          role: selectedRole,
          isTrial: willActivateTrial,
        });
        return;
      }

      if (onSuccess) onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || "Erreur lors de l'enregistrement du compte.");
      setIsSubmitting(false);
    }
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
