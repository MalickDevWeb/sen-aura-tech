/**
 * Compte du candidat (ambassadeur, partenaire) créé dans le formulaire de candidature, sans passer par l'inscription.
 *
 * - Visiteur : il choisit un code PIN ; à l'envoi, le compte CLIENT est créé (la session s'ouvre), puis la candidature
 *   part avec cette session : le serveur la rattache au compte, l'admin n'a rien à relier à la main.
 * - Numéro déjà inscrit : le bloc passe en connexion (« Entrez votre code PIN ») ; rien de ce qui est saisi n'est perdu.
 * - Déjà connecté : rien à faire, la candidature est liée à la session.
 * Le PIN ne quitte le navigateur que vers le serveur (HTTPS) et n'est jamais gardé.
 */
import { useState } from "react";
import { authApi } from "@/services/api/endpoints/auth";
import { readAmbassadorReferrer } from "@/services/api/endpoints/referral";
import { sessionActions, useSession } from "@/shared/shell";
import { sanitizeSenegalPhoneInput, validateSenegalPhone } from "@/shared/utils/phoneValidator";
import { pin as newPinRule } from "@/shared/validation";

export type ApplicantAccountMode = "create" | "login";
export type ApplicantAccountField = "phone" | "email" | "pin" | "confirmPin";
export type ApplicantAccountErrors = Partial<Record<ApplicantAccountField, string>>;

export interface ApplicantContact {
  fullName: string;
  phone: string;
  email?: string;
  /** Ville ou région du candidat (« Dakar » si vide) */
  region?: string;
}

/** Échec : erreurs par champ et, si l'erreur ne vise aucun champ (réseau, serveur), un message général. */
export interface AccountOutcome {
  ok: boolean;
  errors: ApplicantAccountErrors;
  message?: string;
}

export const ACCOUNT_EXISTS_MESSAGE = "Ce numéro a déjà un compte. Entrez votre code PIN pour continuer.";
const PHONE_MESSAGE = "Pour créer votre compte, indiquez un numéro sénégalais (77, 78, 76, 70, 75, 71 ou 33).";
const EMAIL_TAKEN = "Cette adresse e-mail est déjà utilisée par un autre compte. Indiquez-en une autre.";
const NETWORK = "Connexion au serveur impossible. Vérifiez votre réseau et réessayez.";
const OK: AccountOutcome = { ok: true, errors: {} };
const fail = (errors: ApplicantAccountErrors, message?: string): AccountOutcome => ({ ok: false, errors, message });
const fourDigits = (v: string) => v.replace(/\D/g, "").slice(0, 4);

export function useApplicantAccount() {
  const { isLoggedIn, user } = useSession();
  const [mode, setMode] = useState<ApplicantAccountMode>("create");
  const [pin, setPinValue] = useState("");
  const [confirmPin, setConfirmValue] = useState("");
  const [errors, setErrors] = useState<ApplicantAccountErrors>({});
  // Compte créé (ou connexion faite) même si la relecture de la session a échoué : on ne le recrée jamais.
  const [ready, setReady] = useState(false);
  const needsAccount = !isLoggedIn && !ready;

  const clear = (...fields: ApplicantAccountField[]) =>
    setErrors((prev) =>
      fields.some((f) => prev[f]) ? { ...prev, ...Object.fromEntries(fields.map((f) => [f, undefined])) } : prev,
    );
  const setPin = (v: string) => {
    setPinValue(fourDigits(v));
    clear("pin");
  };
  const setConfirmPin = (v: string) => {
    setConfirmValue(fourDigits(v));
    clear("confirmPin");
  };
  /** Autre numéro : on repart sur une création de compte. */
  const phoneChanged = () => {
    if (mode === "login") {
      setMode("create");
      setPinValue("");
    }
    clear("phone", "pin");
  };
  const toLogin = (): AccountOutcome => {
    setMode("login");
    setPinValue("");
    setConfirmValue("");
    return fail({});
  };

  /** Contrôle local, sans réseau : numéro sénégalais et code PIN (mêmes règles que l'inscription). */
  const check = (phone: string): ApplicantAccountErrors => {
    if (!needsAccount) return {};
    const found: ApplicantAccountErrors = {};
    if (!validateSenegalPhone(phone).isValid) found.phone = PHONE_MESSAGE;
    if (mode === "login") {
      if (!/^\d{4}$/.test(pin)) found.pin = "Entrez votre code PIN (4 chiffres).";
    } else {
      const rule = newPinRule.safeParse(pin);
      if (!rule.success) found.pin = rule.error.issues[0]?.message ?? "Code PIN invalide.";
      if (!confirmPin) found.confirmPin = "Veuillez confirmer votre code PIN.";
      else if (rule.success && confirmPin !== pin) found.confirmPin = "Les deux codes PIN ne correspondent pas.";
    }
    setErrors(found);
    return found;
  };

  const create = async (phone: string, c: ApplicantContact): Promise<AccountOutcome> => {
    const email = c.email?.trim().toLowerCase() || "";
    const taken = await authApi.checkUniqueness(phone, email);
    if (taken.ok && taken.data && !taken.data.available) {
      if (taken.data.isPhoneTaken) return toLogin();
      if (taken.data.isEmailTaken) return fail({ email: EMAIL_TAKEN });
    }
    const res = await authApi.register({
      fullName: c.fullName.trim(),
      phone,
      email: email || undefined,
      pin,
      role: "CLIENT",
      region: c.region?.trim().slice(0, 100) || "Dakar",
      referrerCode: readAmbassadorReferrer()?.code,
    });
    if (res.ok && res.data?.account) return OK;
    if (res.status === 409) return /e-?mail/i.test(res.error ?? "") ? fail({ email: EMAIL_TAKEN }) : toLogin();
    return fail({}, res.status === 0 ? NETWORK : res.error || "Votre compte n'a pas pu être créé. Réessayez.");
  };

  const login = async (phone: string): Promise<AccountOutcome> => {
    const res = await authApi.verifyPin(phone, pin);
    if (res.ok && res.data?.account) return OK;
    if (res.status === 404) {
      setMode("create");
      setPinValue("");
      return fail({}, "Ce numéro n'a pas encore de compte : choisissez un code PIN pour le créer.");
    }
    if (res.status === 401) return fail({ pin: res.error || "Code PIN incorrect." });
    if (res.status === 403) return fail({ pin: res.error || "Accès temporairement bloqué. Réessayez plus tard." });
    return fail({}, res.status === 0 ? NETWORK : res.error || "Connexion impossible pour le moment. Réessayez.");
  };

  /** Crée le compte ou connecte le candidat ; la session est ensuite relue sans quitter la page. */
  const ensure = async (contact: ApplicantContact): Promise<AccountOutcome> => {
    if (!needsAccount) return OK;
    const local = check(contact.phone);
    if (Object.keys(local).length) return fail(local);
    const phone = sanitizeSenegalPhoneInput(contact.phone);
    const outcome = mode === "login" ? await login(phone) : await create(phone, contact);
    if (!outcome.ok) {
      setErrors(outcome.errors);
      return outcome;
    }
    setReady(true);
    setPinValue("");
    setConfirmValue("");
    await sessionActions.reload();
    return OK;
  };

  return {
    needsAccount,
    isLoggedIn,
    user,
    mode,
    pin,
    confirmPin,
    setPin,
    setConfirmPin,
    errors,
    phoneChanged,
    check,
    ensure,
  };
}

export type ApplicantAccount = ReturnType<typeof useApplicantAccount>;
