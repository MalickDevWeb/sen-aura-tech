import React, { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { partnersApi } from "@/services/api/endpoints/partners";
import { partnerApplySchema } from "@/services/api/contract/domains/quotes";
import { useValidatedForm } from "@/shared/validation";
import { Button, Dialog, Input, PhoneInput, Select, Textarea } from "@/shared/ui";

const CITIES = ["Dakar", "Thiès", "Saint-Louis", "Touba", "Kaolack", "Ziguinchor", "Mbour", "Autre"].map((c) => ({
  value: c,
  label: c,
}));

const PARTNER_ROLES = [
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

/** Candidature au programme partenaires → partnersApi.apply (POST /api/partners/apply), validée par partnerApplySchema. */
export const RegisterPartnerModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [partnerId, setPartnerId] = useState<string | null>(null);
  const { errors, submit: runValidated, clearError, setServerErrors } = useValidatedForm(partnerApplySchema);

  const set =
    (key: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      setForm((f) => ({ ...f, [key]: e.target.value }));
      clearError(key);
    };

  const close = () => {
    onClose();
    if (partnerId) {
      setForm(EMPTY);
      setPartnerId(null);
    }
    setError("");
    setServerErrors(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    await runValidated(form, async (data) => {
      setLoading(true);
      try {
        const res = await partnersApi.apply(data);
        if (!res.ok || !res.data) {
          setServerErrors((res.data as { fieldErrors?: Record<string, string> } | null)?.fieldErrors);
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

  if (partnerId !== null) {
    return (
      <Dialog open={open} onClose={close} size="sm" ariaLabel="Candidature envoyée">
        <div className="text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gold-50 text-gold-600">
            <CheckCircle2 className="h-7 w-7" />
          </span>
          <h2 className="mt-4 text-[19px] font-extrabold text-navy-900">Candidature envoyée</h2>
          <p className="mt-2 text-[14px] text-ink-600">
            Merci {form.name.split(" ")[0]}. Notre équipe étudie votre profil <strong>{form.domain}</strong> et vous
            recontacte par WhatsApp ou e-mail.
          </p>
          {partnerId && (
            <p className="mt-4 rounded-xl bg-ink-50 px-4 py-3 text-[13px] text-ink-700">
              Référence de candidature : <strong className="text-navy-900">{partnerId}</strong>
            </p>
          )}
          <Button className="mt-6" fullWidth onClick={close}>
            Fermer
          </Button>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      size="md"
      title="Devenir partenaire"
      description="Inscrivez-vous au programme SEN AURA PARTNERS. Votre candidature est validée par notre équipe."
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <Input
          label="Nom complet"
          name="name"
          required
          maxLength={80}
          error={errors.name}
          value={form.name}
          onChange={set("name")}
          placeholder="Prénom Nom"
          autoComplete="name"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="E-mail"
            name="email"
            type="email"
            required
            maxLength={160}
            error={errors.email}
            value={form.email}
            onChange={set("email")}
            placeholder="vous@exemple.com"
            autoComplete="email"
          />
          <PhoneInput
            label="Téléphone (Wave / OM)"
            name="phone"
            required
            error={errors.phone}
            value={form.phone}
            onChange={set("phone")}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Rôle souhaité"
            name="domain"
            error={errors.domain}
            options={PARTNER_ROLES}
            value={form.domain}
            onChange={set("domain")}
          />
          <Select
            label="Ville"
            name="city"
            error={errors.city}
            options={CITIES}
            value={form.city}
            onChange={set("city")}
          />
        </div>
        <Input
          label="Entreprise / structure"
          name="company"
          maxLength={120}
          error={errors.company}
          hint="Facultatif"
          value={form.company}
          onChange={set("company")}
          autoComplete="organization"
        />
        <Textarea
          label="Votre motivation"
          name="motivation"
          maxLength={2000}
          error={errors.motivation}
          hint="Facultatif — réseau, expérience, secteurs visés."
          rows={3}
          value={form.motivation}
          onChange={set("motivation")}
        />
        {error && (
          <p role="alert" className="rounded-xl bg-ink-50 px-4 py-3 text-[13.5px] font-medium text-danger-500">
            {error}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={close}>
            Annuler
          </Button>
          <Button type="submit" variant="secondary" loading={loading}>
            Envoyer ma candidature
          </Button>
        </div>
      </form>
    </Dialog>
  );
};
