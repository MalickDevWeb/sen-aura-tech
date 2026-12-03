import React from "react";
import { Input, Select, Textarea } from "@/shared/ui";
import { PROSPECT_SECTORS } from "../../../../constants/program";
import type { ProspectFormState } from "./useProspectForm";

/** Champs du formulaire prospect. */
export const ProspectFormFields: React.FC<Pick<ProspectFormState, "form" | "errors" | "set" | "isEdit">> = ({
  form,
  errors,
  set,
  isEdit,
}) => (
  <>
    <div className="grid gap-4 sm:grid-cols-2">
      <Input
        name="companyName"
        label="Entreprise"
        required
        value={form.companyName}
        onChange={set("companyName")}
        error={errors.companyName}
        disabled={isEdit}
        hint={isEdit ? "Corrigible uniquement par l'équipe SEN AURA TECH." : undefined}
        placeholder="Ex. Groupe Teranga Immobilier"
      />
      <Input
        name="contactName"
        label="Nom du contact"
        required
        value={form.contactName}
        onChange={set("contactName")}
        error={errors.contactName}
        placeholder="Ex. Cheikh Tall"
      />
    </div>
    <div className="grid gap-4 sm:grid-cols-2">
      <Input
        name="phone"
        label="Téléphone / WhatsApp"
        type="tel"
        inputMode="tel"
        required
        value={form.phone}
        onChange={set("phone")}
        error={errors.phone}
        placeholder="77 000 00 00"
      />
      <Input
        name="email"
        label="Email"
        type="email"
        value={form.email}
        onChange={set("email")}
        error={errors.email}
        placeholder="contact@entreprise.sn"
        hint="Facultatif"
      />
    </div>
    <div className="grid gap-4 sm:grid-cols-2">
      <Select
        name="sector"
        label="Secteur"
        required
        options={PROSPECT_SECTORS}
        value={form.sector}
        onChange={set("sector")}
        error={errors.sector}
      />
      <Input
        name="city"
        label="Ville"
        required
        value={form.city}
        onChange={set("city")}
        error={errors.city}
        placeholder="Dakar, Thiès, Mbour…"
      />
    </div>
    <Textarea
      name="clientNeed"
      label="Besoin du client"
      required
      rows={3}
      value={form.clientNeed}
      onChange={set("clientNeed")}
      error={errors.clientNeed}
      placeholder="Ex. Application de gestion de stocks + 4 caméras de surveillance."
    />
    <Input
      name="estimatedBudgetFCFA"
      label="Budget estimé (FCFA)"
      type="number"
      inputMode="numeric"
      min={0}
      step={50000}
      value={form.estimatedBudgetFCFA}
      onChange={set("estimatedBudgetFCFA")}
      error={errors.estimatedBudgetFCFA}
      placeholder="Ex. 1 500 000"
      hint="Facultatif — une estimation suffit."
    />
    <Textarea
      name="notes"
      label="Notes"
      rows={2}
      value={form.notes}
      onChange={set("notes")}
      error={errors.notes}
      hint="Facultatif — visibles par vous et l'équipe."
    />
  </>
);
