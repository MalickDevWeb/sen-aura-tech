/** État et envoi du formulaire « Devenir partenaire » (compte du candidat compris). */
import React, { useEffect, useState } from "react";
import type { UserDTO } from "@/services/api/contracts";
import { partnersApi } from "@/services/api/endpoints/partners";
import { partnerApplySchema } from "@/services/api/contract/domains/quotes";
import { useValidatedForm } from "@/shared/validation";
import { useApplicantAccount } from "@/shared/hooks/useApplicantAccount";

export const PARTNER_ROLES = [
  { value: "Apporteur d'affaires", label: "Apporteur d'affaires" },
  { value: "Ambassadeur", label: "Ambassadeur" },
  { value: "Créateur de contenu", label: "Créateur de contenu" },
  { value: "Commercial partenaire", label: "Commercial partenaire" },
  { value: "Expert partenaire", label: "Expert partenaire" },
];

const EMPTY = {
  name: "",
  email: "",
  phone: "",
  company: "",
  city: "Dakar",
  domain: PARTNER_ROLES[0].value,
  motivation: "",
};

/** Personne connectée : nom, téléphone et e-mail repris du compte (seulement dans les champs encore vides). */
const withContact = (form: typeof EMPTY, user: UserDTO) => ({
  ...form,
  name: form.name || user.fullName || "",
  phone: form.phone || user.phone || "",
  email: form.email || user.email || "",
});

export function useRegisterPartner(onClose: () => void) {
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [partnerId, setPartnerId] = useState<string | null>(null);
  const { errors, submit: runValidated, clearError, setServerErrors } = useValidatedForm(partnerApplySchema);
  const account = useApplicantAccount();
  const { isLoggedIn, user } = account;
  useEffect(() => {
    if (isLoggedIn) setForm((f) => withContact(f, user));
  }, [isLoggedIn, user]);

  const set =
    (key: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      setForm((f) => ({ ...f, [key]: e.target.value }));
      clearError(key);
      if (key === "phone") account.phoneChanged();
    };

  const close = () => {
    onClose();
    if (partnerId) {
      setForm(isLoggedIn ? withContact(EMPTY, user) : EMPTY);
      setPartnerId(null);
    }
    setError("");
    setServerErrors(null);
  };

  /** Compte (création ou connexion) avant la candidature : la session ouverte la rattache au compte. */
  const prepareAccount = async (data: { name?: string; phone?: string; email?: string; city?: string }) => {
    const acc = await account.ensure({
      fullName: data.name ?? "",
      phone: data.phone ?? "",
      email: data.email,
      region: data.city,
    });
    if (acc.ok) return true;
    const { phone, email } = acc.errors;
    setServerErrors({ ...(phone ? { phone } : {}), ...(email ? { email } : {}) });
    setError(acc.message ?? "");
    focusIn(email ? "email" : phone ? "phone" : acc.errors.confirmPin ? "confirmPin" : "pin");
    return false;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const accountErrors = account.check(form.phone);
    await runValidated(form, async (data) => {
      if (Object.keys(accountErrors).length) {
        if (accountErrors.phone) setServerErrors({ phone: accountErrors.phone });
        focusIn(accountErrors.phone ? "phone" : accountErrors.pin ? "pin" : "confirmPin");
        return;
      }
      setLoading(true);
      try {
        if (!(await prepareAccount(data))) return;
        const res = await partnersApi.apply(data);
        if (!res.ok || !res.data) {
          setServerErrors(res.data?.fieldErrors);
          setError(
            res.status === 0
              ? "Connexion impossible. Vérifiez votre réseau et réessayez."
              : res.error || "La candidature n'a pas pu être enregistrée. Réessayez.",
          );
          return;
        }
        setPartnerId(res.data.partnerId ?? "");
      } finally {
        setLoading(false);
      }
    });
  };

  return { form, set, close, submit, loading, error, partnerId, errors, account };
}

/** Curseur sur un champ de la fenêtre de candidature. */
function focusIn(name: string) {
  setTimeout(() => document.querySelector<HTMLElement>(`[role="dialog"] [name="${CSS.escape(name)}"]`)?.focus(), 0);
}
