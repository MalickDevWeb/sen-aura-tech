/** Étape 3 : durée, frais d'inscription et statut de publication. */
import React from "react";
import { formatCurrency } from "@/config/constants";
import { Input, Select } from "@/shared/ui";
import { FormSection } from "@/shared/components/workspace/SpaceKit";
import type { CourseUploadFormState } from "./useCourseUploadForm";

export const CoursePricingSection: React.FC<{ f: CourseUploadFormState; currency: "FCFA" | "EUR" }> = ({
  f,
  currency,
}) => (
  <FormSection step={3} title="Durée & tarif">
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Input
        label="Durée"
        name="duration"
        required
        maxLength={40}
        value={f.duration}
        onChange={f.change("duration", f.setDuration)}
        placeholder="Ex. 25 heures"
        error={f.fieldError("duration")}
      />
      <Input
        label="Date de démarrage (facultative)"
        name="startAt"
        type="date"
        value={f.startAt}
        onChange={f.change("startAt", f.setStartAt)}
        error={f.fieldError("startAt")}
      />
      <Input
        label="Frais d'inscription (FCFA)"
        name="priceFCFA"
        required
        type="number"
        inputMode="numeric"
        min={0}
        value={f.price}
        onChange={f.change("priceFCFA", f.setPrice)}
        placeholder="Ex. 75000"
        error={f.fieldError("priceFCFA")}
        hint={f.previewPrice > 0 && currency === "EUR" ? `≈ ${formatCurrency(f.previewPrice, "EUR")}` : undefined}
      />
      <Select
        label="Publication"
        name="status"
        value={f.status}
        onChange={f.change("status", f.setStatus)}
        options={[
          { value: "PUBLIE", label: "Publiée — visible sur l'Academy" },
          { value: "BROUILLON", label: "Brouillon — visible uniquement dans mon espace" },
        ]}
        error={f.fieldError("status")}
      />
    </div>
  </FormSection>
);
