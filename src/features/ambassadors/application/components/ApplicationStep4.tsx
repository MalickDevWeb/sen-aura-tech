import React from "react";
import { Input, Textarea } from "@/shared/ui";
import type { ApplicationStepProps } from "./ApplicationStep1";

/** Étape 4 — canaux de communication et motivation. */
export const ApplicationStep4: React.FC<ApplicationStepProps> = ({ formData, errors, update }) => (
  <div className="space-y-4">
    <fieldset>
      <legend className="mb-2 text-[13px] font-semibold text-navy-900">
        Réseaux sociaux actifs <span className="font-normal text-ink-600">(facultatif)</span>
      </legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          name="whatsapp"
          aria-label="WhatsApp"
          value={formData.whatsapp}
          onChange={(e) => update("whatsapp", e.target.value)}
          placeholder="WhatsApp (+221…)"
          inputMode="tel"
          error={errors.whatsapp}
        />
        <Input
          name="linkedin"
          aria-label="LinkedIn"
          value={formData.linkedin}
          onChange={(e) => update("linkedin", e.target.value)}
          placeholder="LinkedIn"
        />
        <Input
          name="facebook"
          aria-label="Facebook"
          value={formData.facebook}
          onChange={(e) => update("facebook", e.target.value)}
          placeholder="Facebook"
        />
        <Input
          name="instagram"
          aria-label="Instagram ou TikTok"
          value={formData.instagram}
          onChange={(e) => update("instagram", e.target.value)}
          placeholder="Instagram / TikTok"
        />
      </div>
    </fieldset>
    <Textarea
      name="motivation"
      label="Pourquoi souhaitez-vous devenir ambassadeur ?"
      required
      rows={4}
      value={formData.motivation}
      onChange={(e) => update("motivation", e.target.value)}
      error={errors.motivation}
      hint={
        errors.motivation ? undefined : "Expliquez comment vous comptez recommander nos solutions dans votre réseau."
      }
      placeholder="Ex. Je travaille avec de nombreux commerces à Thiès qui cherchent à digitaliser leur caisse…"
    />
  </div>
);
