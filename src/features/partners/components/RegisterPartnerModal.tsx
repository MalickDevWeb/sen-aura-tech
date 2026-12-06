import React from "react";
import { Button, Dialog, Input, PhoneInput, Select, Textarea } from "@/shared/ui";
import { useSiteNav } from "@/shared/shell";
import { ApplicantAccountFields } from "@/shared/components/forms/ApplicantAccountFields";
import { RegisterPartnerSuccess } from "./RegisterPartnerSuccess";
import { PARTNER_ROLES, useRegisterPartner } from "./useRegisterPartner";

const CITIES = ["Dakar", "Thiès", "Saint-Louis", "Touba", "Kaolack", "Ziguinchor", "Mbour", "Autre"].map((c) => ({
  value: c,
  label: c,
}));

/**
 * Candidature au programme partenaires → partnersApi.apply (POST /api/partners/apply), validée par partnerApplySchema.
 * Visiteur : le compte est créé dans la même fenêtre (code PIN) avant l'envoi, la candidature y est donc rattachée.
 */
export const RegisterPartnerModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const { form, set, close, submit, loading, error, partnerId, errors, account } = useRegisterPartner(onClose);
  const { navigate } = useSiteNav();
  const { isLoggedIn } = account;

  if (partnerId !== null) {
    return (
      <RegisterPartnerSuccess
        open={open}
        onClose={close}
        firstName={form.name.split(" ")[0] ?? ""}
        domain={form.domain}
        partnerId={partnerId}
        onTrack={
          isLoggedIn
            ? () => {
                close();
                navigate("dashboard");
              }
            : undefined
        }
      />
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
        <ApplicantAccountFields account={account} />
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
