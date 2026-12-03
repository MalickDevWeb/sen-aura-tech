import React, { useRef, useState } from "react";
import { Lock, Smartphone } from "lucide-react";
import confetti from "canvas-confetti";
import { store } from "@/shared/state/store";
import { SecurityPinService } from "../services/securityPinService";
import { sanitizeSenegalPhoneInput, formatSenegalPhone, detectSenegalCarrier } from "@/shared/utils/phoneValidator";
import { authLoginSchema, validateWithZod } from "@/shared/utils/validationSchemas";
import { getWhatsAppLink, generateForgotPinRequestWhatsAppMsg } from "@/services/notifications/whatsappHelper";
import { Button } from "@/shared/ui/Button";
import { PhoneInput, PinInput } from "@/shared/ui/Form";
import { IS_MOCK_API } from "@/services/api/config";
import { AuthErrorAlert } from "./AuthErrorAlert";
import { DemoAccountsPanel } from "./DemoAccountsPanel";
import { AUTH_CONFETTI_COLORS, authLinkClass, PhoneHint } from "./authShared";

interface AuthLoginFormProps {
  onSuccess?: () => void;
  onClose: () => void;
  /** Bascule automatique vers l'inscription quand le numéro n'a pas de compte (reçoit le numéro saisi) */
  switchToRegister: (phone: string, pin?: string) => void;
  /** Lien « Créer un compte » (absent en mode maintenance) — reçoit le numéro déjà saisi */
  onCreateAccount?: (phone: string) => void;
  /** Numéro déjà connu (ex. saisi dans la demande de devis) */
  initialPhone?: string;
  setError: (err: string) => void;
  error: string;
}

export const AuthLoginForm: React.FC<AuthLoginFormProps> = ({
  onSuccess,
  onClose,
  switchToRegister,
  onCreateAccount,
  setError,
  error,
  initialPhone,
}) => {
  const [phone, setPhone] = useState(initialPhone ?? "");
  const [pin, setPin] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const phoneRef = useRef<HTMLInputElement>(null);
  const pinRef = useRef<HTMLInputElement>(null);

  const cleanDigits = sanitizeSenegalPhoneInput(phone);
  const carrierInfo = detectSenegalCarrier(cleanDigits);

  const handleForgotPin = () => {
    const trimmedPhone = phone.trim();
    if (!trimmedPhone) {
      setError("Veuillez renseigner votre numéro de téléphone d'abord.");
      phoneRef.current?.focus();
      return;
    }
    setError("");
    const msg = generateForgotPinRequestWhatsAppMsg(trimmedPhone, "");
    window.open(getWhatsAppLink("705334611", msg), "_blank", "noopener,noreferrer");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitCredentials(phone, pin);
  };

  /** Connexion téléphone + PIN (formulaire, ou bouton d'un compte de démonstration : même chemin). */
  const submitCredentials = async (phone: string, pin: string) => {
    setError("");
    setFieldErrors({});

    const validation = validateWithZod(authLoginSchema, { phone, pin });
    if (!validation.success) {
      setFieldErrors(validation.errors);
      setError(validation.firstError);
      (validation.errors.phone ? phoneRef : pinRef).current?.focus();
      return;
    }

    setIsSubmitting(true);
    const cleanPhone = sanitizeSenegalPhoneInput(phone);

    try {
      const authRes = await SecurityPinService.authenticate(cleanPhone, pin);
      if (!authRes.success) {
        if (authRes.error && authRes.error.includes("n'a pas encore de compte")) {
          // Numéro inconnu : on bascule vers l'inscription avec ce qui a été saisi (message d'accueil, pas d'erreur)
          setError("");
          switchToRegister(phone, pin);
        } else {
          const loginError = authRes.error || "Numéro ou code PIN incorrect.";
          setFieldErrors({ pin: loginError });
          setError(loginError);
          pinRef.current?.focus();
        }
        setIsSubmitting(false);
        return;
      }

      const account = authRes.account!;
      const cleanName = account.fullName || `Utilisateur ${cleanPhone}`;
      const finalRole = account.role || "CLIENT";

      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 }, colors: AUTH_CONFETTI_COLORS });

      store.loginWithPhone(
        phone,
        cleanName,
        finalRole,
        account.region || "Dakar",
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
    } catch (err: any) {
      setError(err?.message || "Erreur lors de l'authentification.");
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <form
        onSubmit={handleSubmit}
        noValidate
        autoComplete="off"
        className="flex flex-col gap-5"
        aria-label="Connexion par téléphone"
      >
        {/* Méthode de connexion : téléphone uniquement (pas de connexion e-mail côté API) */}
        <div className="flex border-b border-ink-200">
          <span className="relative inline-flex items-center gap-2 px-1 pb-3 text-[14px] font-semibold text-navy-900 after:absolute after:inset-x-0 after:-bottom-px after:h-[3px] after:rounded-full after:bg-gold-500">
            <Smartphone className="h-4 w-4" aria-hidden="true" />
            Téléphone
          </span>
        </div>

        <AuthErrorAlert error={error} fieldErrors={fieldErrors} />

        <PhoneInput
          name="phone"
          ref={phoneRef}
          label="Téléphone"
          required
          value={phone}
          maxLength={12}
          error={fieldErrors.phone || undefined}
          hint={<PhoneHint digits={cleanDigits.length} carrier={carrierInfo} />}
          onChange={(e) => {
            const rawDigits = sanitizeSenegalPhoneInput(e.target.value);
            setPhone(formatSenegalPhone(rawDigits));
            if (fieldErrors.phone) setFieldErrors((prev) => ({ ...prev, phone: "" }));
            if (error) setError("");
          }}
          className="[&_div:has(>input[aria-invalid=true])]:border-danger-500"
        />

        <div>
          <PinInput
            name="pin"
            ref={pinRef}
            label="Code PIN"
            required
            value={pin}
            maxLength={4}
            error={fieldErrors.pin || undefined}
            onChange={(e) => {
              setPin(e.target.value.replace(/\D/g, "").slice(0, 4));
              if (fieldErrors.pin) setFieldErrors((prev) => ({ ...prev, pin: "" }));
              if (error) setError("");
            }}
            className="[&_div:has(>input[aria-invalid=true])]:border-danger-500"
          />
          <div className="mt-2 flex justify-end">
            <button type="button" onClick={handleForgotPin} className={authLinkClass}>
              Code PIN oublié ?
            </button>
          </div>
        </div>

        <Button id="btn-auth-submit" type="submit" variant="secondary" size="lg" fullWidth loading={isSubmitting}>
          {isSubmitting ? "Vérification en cours…" : "Se connecter"}
        </Button>

        {onCreateAccount && (
          <p className="text-center text-[14px] text-ink-600">
            Pas encore de compte ?{" "}
            <button type="button" onClick={() => onCreateAccount?.(phone)} className={authLinkClass}>
              Créer un compte
            </button>
          </p>
        )}

        <p className="text-balance text-center text-[12px] text-ink-500">
          <Lock className="mr-1.5 inline h-3.5 w-3.5 align-[-2px] text-gold-600" aria-hidden="true" />
          Accès protégé par code PIN • Chiffrement SHA-256
        </p>
      </form>
      {IS_MOCK_API && (
        <DemoAccountsPanel
          disabled={isSubmitting}
          onPick={(account) => {
            const formatted = formatSenegalPhone(account.phone);
            setPhone(formatted);
            setPin(account.pin);
            void submitCredentials(formatted, account.pin);
          }}
        />
      )}
    </>
  );
};
