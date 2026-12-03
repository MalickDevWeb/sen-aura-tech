import type React from "react";
import { useMemo, useState } from "react";
import { getSession, sessionActions, useSession } from "@/shared/shell";
import { BRAND_CONFIG } from "@/config/constants";
import { accountUpdateSchema } from "@/services/api/contract/domains/identite-v1";
import { useValidatedForm } from "@/shared/validation";

/**
 * Formulaire « Mon compte » : nom, e-mail et région, validés par accountUpdateSchema (même schéma que le serveur),
 * puis enregistrés par sessionActions.updateMyAccount (PATCH /api/v1/identite/comptes/moi).
 */
export const useAccountSettingsForm = () => {
  const { user, readOnly } = useSession();
  const [fullName, setFullName] = useState(user.fullName || "");
  const [email, setEmail] = useState(user.email || "");
  const [region, setRegion] = useState(user.region || "");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const form = useValidatedForm(accountUpdateSchema);

  /** Régions actives du site, plus la région actuelle du compte si elle n'y figure plus. */
  const regionOptions = useMemo(() => {
    const list: string[] = [...BRAND_CONFIG.regions];
    if (user.region && !list.includes(user.region)) list.unshift(user.region);
    return list.map((r) => ({ value: r, label: r }));
  }, [user.region]);

  const unchanged =
    fullName.trim() === (user.fullName || "") &&
    email.trim().toLowerCase() === (user.email || "").toLowerCase() &&
    region === (user.region || "");

  const field = (name: "fullName" | "email" | "region", set: (v: string) => void) => (v: string) => {
    set(v);
    form.clearError(name);
    setFeedback(null);
  };

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const root = e.currentTarget;
    setFeedback(null);
    void form.submit(
      { fullName, email, region },
      async (input) => {
        setSaving(true);
        try {
          const res = await sessionActions.updateMyAccount(input);
          if (!res.ok) {
            form.setServerErrors(res.fieldErrors);
            setFeedback({ tone: "error", text: res.error || "Vos modifications n'ont pas été enregistrées." });
            return;
          }
          // Valeurs telles qu'enregistrées (nom nettoyé, e-mail en minuscules ; e-mail vide = inchangé)
          const saved = getSession().user;
          setFullName(saved.fullName || "");
          setEmail(saved.email || "");
          setRegion(saved.region || "");
          setFeedback({ tone: "success", text: "Vos informations ont été enregistrées." });
        } finally {
          setSaving(false);
        }
      },
      root,
    );
  };

  return {
    user,
    readOnly,
    fullName,
    setFullName: field("fullName", setFullName),
    email,
    setEmail: field("email", setEmail),
    region,
    setRegion: field("region", setRegion),
    regionOptions,
    unchanged,
    saving,
    feedback,
    errors: form.errors,
    submit,
  };
};
