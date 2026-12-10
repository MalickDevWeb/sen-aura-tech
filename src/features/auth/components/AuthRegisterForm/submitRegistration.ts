import confetti from "canvas-confetti";
import { sessionActions } from "@/shared/shell";
import type { UserRole } from "@/services/api/contracts";
import { sanitizeSenegalPhoneInput } from "@/shared/utils/phoneValidator";
import { SecurityPinService } from "../../services/securityPinService";
import { AUTH_CONFETTI_COLORS } from "../authShared";
import { loginExistingAccount } from "./helpers";
import type { AuthRegisterFormProps } from "./types";

interface SubmitRegistrationParams {
  phone: string;
  email: string;
  fullName: string;
  pin: string;
  selectedRole: UserRole;
  region: string;
  activateFreeTrial: boolean;
  setError: (msg: string) => void;
  setFieldErrors: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  setIsSubmitting: (v: boolean) => void;
  focusField: (field: "fullName" | "email" | "pin") => void;
  onSuccess?: () => void;
  onClose: () => void;
  onShowProRegisteredModal: AuthRegisterFormProps["onShowProRegisteredModal"];
}

/** Vérifie l'unicité, connecte un compte existant ou crée le nouveau compte puis ouvre la session. */
export async function submitAuthRegistration({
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
  focusField,
  onSuccess,
  onClose,
  onShowProRegisteredModal,
}: SubmitRegistrationParams): Promise<void> {
  const cleanPhone = sanitizeSenegalPhoneInput(phone);
  const cleanEmail = email.trim();
  const cleanName = fullName.trim();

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
          focusField("pin");
          setIsSubmitting(false);
          return;
        }
        await loginExistingAccount(authRes.account!, phone, pin, {
          fullName: cleanName,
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
        focusField("email");
      } else {
        setError(uniqueness.error || "Un compte avec ces identifiants existe déjà.");
      }
      setIsSubmitting(false);
      return;
    }

    if (!cleanName) {
      // Le nom est obligatoire : on n'invente jamais d'identité
      setFieldErrors({ fullName: "Indiquez votre nom et prénom." });
      focusField("fullName");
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
}
