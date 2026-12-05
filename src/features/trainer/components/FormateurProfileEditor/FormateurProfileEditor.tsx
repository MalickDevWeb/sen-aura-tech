/**
 * Profil formateur affiché sur l'Academy.
 * Lecture : GET /api/trainer/profile ; écriture : PUT /api/trainer/profile (via `trainerApi`, voir useFormateurProfileForm).
 * Validation : `trainerProfileSchema`, mêmes règles que le backend ; ses erreurs 400 `fieldErrors` s'affichent
 * sous les champs.
 * Le nom affiché est repris côté serveur sur les fiches de SES formations.
 */
import React from "react";
import { Award, Save } from "lucide-react";
import { BRAND_CONFIG } from "@/config/constants";
import { Badge, Button, Input, PhoneInput, Select, Textarea, Notice } from "@/shared/ui";
import { FormSection, TagListInput } from "@/shared/components/workspace/SpaceKit";
import { TabHeader } from "@/shared/components/workspace";
import { useFormateurProfileForm } from "./useFormateurProfileForm";
import { ProfileIdentitySection } from "./ProfileIdentitySection";
import { TrainerProfilePreview } from "./TrainerProfilePreview";

interface FormateurProfileEditorProps {
  currency: "FCFA" | "EUR";
  onSaved?: () => void;
}

export const FormateurProfileEditor: React.FC<FormateurProfileEditorProps> = ({ currency, onSaved }) => {
  const form = useFormateurProfileForm(onSaved);
  const { region, setRegion, phone, setPhone, hourlyRate, setHourlyRate, bio, setBio, certifications } = form;
  const { setCertifications, status, loaded, saving, message, setMessage, errors, clearError, change, onSubmit } = form;

  return (
    <form className="space-y-5" onSubmit={onSubmit} noValidate>
      <TabHeader
        title="Profil formateur"
        subtitle="Votre fiche telle que la voient les apprenants sur SEN AURA Academy."
        actions={
          status ? (
            <Badge tone={status === "ACTIVE" ? "success" : "warning"}>
              {status === "ACTIVE" ? "Profil actif" : "En attente de validation"}
            </Badge>
          ) : undefined
        }
      />

      {message && (
        <Notice tone={message.tone} onClose={() => setMessage(null)}>
          {message.text}
        </Notice>
      )}

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-3">
        <div className="min-w-0 space-y-5 xl:col-span-2">
          <ProfileIdentitySection form={form} />

          <FormSection step={2} title="Coordonnées & tarif">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Région"
                name="region"
                value={region}
                onChange={change("region", setRegion)}
                options={(BRAND_CONFIG.regions as string[]).map((r) => ({ value: r, label: r }))}
                error={errors.region}
              />
              <PhoneInput
                label="WhatsApp apprenants"
                name="whatsapp"
                value={phone}
                onChange={change("whatsapp", setPhone)}
                error={errors.whatsapp}
              />
              <Input
                label="Tarif horaire coaching (FCFA)"
                name="hourlyRateFCFA"
                type="number"
                inputMode="numeric"
                min={0}
                value={hourlyRate}
                onChange={change("hourlyRateFCFA", setHourlyRate)}
                placeholder="Ex. 20000"
                error={errors.hourlyRateFCFA}
              />
            </div>
          </FormSection>

          <FormSection step={3} title="Parcours & certifications">
            <div className="space-y-4">
              <Textarea
                label="Présentation"
                name="bio"
                rows={4}
                maxLength={2000}
                value={bio}
                onChange={change("bio", setBio)}
                placeholder="Parcours, diplômes, méthode pédagogique…"
                error={errors.bio}
              />
              <div>
                <TagListInput
                  label="Certifications & habilitations"
                  values={certifications}
                  onChange={(v) => {
                    setCertifications(v);
                    clearError("certifications");
                  }}
                  placeholder="Ex. Cisco CCNA, Habilitation BR"
                  icon={<Award className="h-3.5 w-3.5" aria-hidden="true" />}
                />
                {errors.certifications && (
                  <p className="mt-1.5 text-[12.5px] text-danger-500">{errors.certifications}</p>
                )}
              </div>
            </div>
          </FormSection>
        </div>

        <TrainerProfilePreview
          avatar={form.avatar}
          fullName={form.fullName}
          domain={form.domain}
          region={region}
          bio={bio}
          certifications={certifications}
          available={form.available}
          rate={form.rate}
          currency={currency}
        />
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-ink-100 pt-5 sm:flex-row sm:justify-end">
        <Button type="submit" loading={saving} disabled={!loaded} icon={<Save className="h-4 w-4" />}>
          Enregistrer le profil
        </Button>
      </div>
    </form>
  );
};
