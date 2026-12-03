import React, { useEffect, useRef, useState } from "react";
import { Lock, Sparkles } from "lucide-react";
import confetti from "canvas-confetti";
import { store } from "@/shared/state/store";
import { UserRole } from "@/services/api/contracts";
import { BRAND_CONFIG } from "@/config/constants";
import { SecurityPinService } from "../services/securityPinService";
import { sanitizeSenegalPhoneInput, formatSenegalPhone, detectSenegalCarrier } from "@/shared/utils/phoneValidator";
import { authRegisterSchema, validateWithZod } from "@/shared/utils/validationSchemas";
import { Button } from "@/shared/ui/Button";
import { Input, PhoneInput, PinInput, Select } from "@/shared/ui/Form";
import { Notice } from "@/shared/ui/Notice";
import { AuthErrorAlert } from "./AuthErrorAlert";
import { AUTH_CONFETTI_COLORS, authLinkClass, PhoneHint } from "./authShared";
import { type AuthPrefill, toLocalPhone } from "./authPrefill";

interface AuthRegisterFormProps {
  onSuccess?: () => void;
  onClose: () => void;
  setError: (err: string) => void;
  error: string;
  onShowProRegisteredModal: (data: any) => void;
  /** Lien « Déjà un compte ? Se connecter » */
  switchToLogin?: () => void;
  /** Nom, téléphone, e-mail déjà saisis (devis, connexion) */
  prefill?: AuthPrefill;
}

const ROLE_OPTIONS = [
  { value: "CLIENT", label: "Particulier / Client" },
  { value: "PROFESSIONAL", label: "Prestataire Pro" },
  { value: "FORMATEUR", label: "Formateur Academy" },
  { value: "VENDEUR", label: "Boutique & Vendeur" },
];

const FIELD_ORDER = ["fullName", "phone", "email", "pin", "confirmPin"] as const;
const invalidBorder = "[&_div:has(>input[aria-invalid=true])]:border-danger-500";

export const AuthRegisterForm: React.FC<AuthRegisterFormProps> = ({
  onSuccess,
  onClose,
  setError,
  error,
  onShowProRegisteredModal,
  switchToLogin,
  prefill,
}) => {
  const [phone, setPhone] = useState(toLocalPhone(prefill?.phone));
  const [email, setEmail] = useState(prefill?.email ?? "");
  const [fullName, setFullName] = useState(prefill?.fullName ?? "");
  const [selectedRole, setSelectedRole] = useState<UserRole>("CLIENT");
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
          const account = authRes.account!;
          confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 }, colors: AUTH_CONFETTI_COLORS });
          store.loginWithPhone(
            phone,
            account.fullName || fullName.trim(),
            account.role || selectedRole,
            account.region || region,
            pin,
            account.proStatus,
            account.trialExpiresAt,
            account.proApproved,
            account.id,
            account.email,
          );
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
      store.loginWithPhone(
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

  const isProRole = selectedRole === "PROFESSIONAL" || selectedRole === "FORMATEUR" || selectedRole === "VENDEUR";
  const legendClass = "mb-3 flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.12em] text-navy-900";
  const stepClass =
    "flex h-5 w-5 items-center justify-center rounded-full bg-gold-500 text-[11px] font-extrabold text-navy-950";

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      autoComplete="off"
      className="flex flex-col gap-5"
      aria-label="Création de compte"
    >
      {prefill?.unknownPhone && !error && (
        <Notice tone="info" title="Ce numéro n'a pas encore de compte">
          {prefill.pin ? "Votre numéro et votre code PIN sont repris. " : "Votre numéro est repris. "}
          {prefill.fullName ? "Vérifiez vos informations" : "Ajoutez votre nom"}
          {prefill.pin ? ", puis confirmez simplement votre code PIN." : ", puis choisissez votre code PIN."}
        </Notice>
      )}
      <AuthErrorAlert error={error} fieldErrors={fieldErrors} />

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

      <fieldset>
        <legend className={legendClass}>
          <span className={stepClass} aria-hidden="true">
            2
          </span>
          Sécurité & espace
        </legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <PinInput
            ref={refs.pin}
            name="pin"
            label="Code PIN (4 chiffres)"
            required
            autoComplete="new-password"
            maxLength={4}
            value={pin}
            placeholder="••••"
            error={fieldErrors.pin || undefined}
            className={invalidBorder}
            onChange={(e) => {
              setPin(e.target.value.replace(/\D/g, "").slice(0, 4));
              clearField("pin");
            }}
          />
          <PinInput
            ref={refs.confirmPin}
            name="confirmPin"
            label="Confirmer le code PIN"
            required
            autoComplete="new-password"
            maxLength={4}
            value={confirmPin}
            placeholder="••••"
            error={fieldErrors.confirmPin || undefined}
            className={invalidBorder}
            onChange={(e) => {
              setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 4));
              clearField("confirmPin");
            }}
          />
          <Select
            name="region"
            label="Région"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            options={BRAND_CONFIG.regions.map((r) => ({ value: r, label: r }))}
          />
          <Select
            name="role"
            label="Type d'espace"
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value as UserRole)}
            options={ROLE_OPTIONS}
          />
        </div>

        {isProRole && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-gold-200 bg-gold-50 p-3.5">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-gold-700" aria-hidden="true" />
            <div>
              <p className="text-[13.5px] font-semibold text-navy-900">
                {selectedRole === "FORMATEUR"
                  ? "Formateur Academy"
                  : selectedRole === "VENDEUR"
                    ? "Boutique & Vendeur"
                    : "Prestataire Pro"}
              </p>
              <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-700">
                {selectedRole === "FORMATEUR"
                  ? "Examen du profil par la direction avec notifications WhatsApp et Email."
                  : selectedRole === "VENDEUR"
                    ? "Vérification de boutique avec notifications WhatsApp et Email."
                    : "Examen de conformité avec notifications WhatsApp et Email dès validation."}
              </p>
            </div>
          </div>
        )}
      </fieldset>

      <Button id="btn-auth-submit" type="submit" variant="secondary" size="lg" fullWidth loading={isSubmitting}>
        {isSubmitting ? "Vérification en cours…" : "Créer mon compte"}
      </Button>

      {switchToLogin && (
        <p className="text-center text-[14px] text-ink-600">
          Déjà un compte ?{" "}
          <button type="button" onClick={switchToLogin} className={authLinkClass}>
            Se connecter
          </button>
        </p>
      )}

      <p className="text-balance text-center text-[12px] text-ink-500">
        <Lock className="mr-1.5 inline h-3.5 w-3.5 align-[-2px] text-gold-600" aria-hidden="true" />
        Accès protégé par votre code PIN personnel · jamais affiché ni partagé
      </p>
    </form>
  );
};
