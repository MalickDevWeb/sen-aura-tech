/** Formulaire « Ma fiche prestataire » (fiche Marketplace). */
import React from "react";
import { Save } from "lucide-react";
import { BRAND_CONFIG } from "@/config/constants";
import { Button, Card, CardHeader, Input, PhoneInput, Select, Textarea } from "@/shared/ui";
import { SkillsField } from "./SkillsField";
import { ServiceOffersEditor } from "./ServiceOffersEditor";
import type { ProProfileEditorState } from "./useProProfileEditor";

export const ProProfileFormCard: React.FC<{ f: ProProfileEditorState }> = ({ f }) => {
  const {
    fullName,
    setFullName,
    category,
    categoryOptions,
    setCategory,
    region,
    setRegion,
    phone,
    setPhone,
    hourlyRate,
    setHourlyRate,
    serviceOffers,
    setServiceOffers,
    bio,
    setBio,
    skills,
    setSkills,
    available,
    setAvailable,
    errors,
    clearError,
    skillsError,
    saving,
    loadingProfile,
    uploading,
    handleSave,
  } = f;
  return (
    <Card as="section" padding="lg">
      <CardHeader title="Ma fiche prestataire" />
      <form onSubmit={handleSave} noValidate className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Nom complet / raison sociale"
            name="fullName"
            required
            maxLength={120}
            value={fullName}
            error={errors.fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              clearError("fullName");
            }}
          />
          <Select
            label="Spécialité principale"
            name="category"
            options={categoryOptions}
            value={category}
            error={errors.category}
            onChange={(e) => {
              setCategory(e.target.value);
              clearError("category");
            }}
          />
          <Select
            label="Région principale"
            name="region"
            options={Array.from(new Set([...BRAND_CONFIG.regions, region].filter(Boolean))).map((r: string) => ({
              value: r,
              label: r,
            }))}
            value={region}
            error={errors.region}
            onChange={(e) => {
              setRegion(e.target.value);
              clearError("region");
            }}
          />
          <PhoneInput
            label="Téléphone / WhatsApp"
            name="phone"
            required
            value={phone}
            error={errors.phone}
            onChange={(e) => {
              setPhone(e.target.value);
              clearError("phone");
            }}
          />
          <Input
            label="Tarif horaire (FCFA)"
            name="hourlyRateFCFA"
            type="number"
            inputMode="numeric"
            min={500}
            step={500}
            value={hourlyRate}
            error={errors.hourlyRateFCFA}
            onChange={(e) => {
              setHourlyRate(e.target.value);
              clearError("hourlyRateFCFA");
            }}
            placeholder="Facultatif — ex. 15000"
          />
          <div>
            <p className="mb-1 text-[13px] font-semibold text-navy-900">Disponibilité</p>
            <label className="flex h-11 cursor-pointer items-center gap-3 rounded-xl border border-ink-200 px-4 text-[14px] text-navy-900">
              <input
                type="checkbox"
                checked={available}
                onChange={(e) => setAvailable(e.target.checked)}
                className="h-4 w-4 accent-navy-900"
              />
              Disponible pour de nouvelles missions
            </label>
          </div>
        </div>

        <SkillsField
          skills={skills}
          error={skillsError}
          onChange={(next) => {
            setSkills(next);
            clearError("skills");
          }}
        />

        <ServiceOffersEditor offers={serviceOffers} onChange={setServiceOffers} />

        <Textarea
          label="Présentation"
          name="bio"
          rows={4}
          value={bio}
          error={errors.bio}
          onChange={(e) => {
            setBio(e.target.value);
            clearError("bio");
          }}
          maxLength={5000}
          placeholder="Votre expérience, vos équipements maîtrisés, vos références…"
        />

        <Button
          type="submit"
          loading={saving}
          disabled={loadingProfile || uploading}
          icon={saving ? undefined : <Save className="h-4 w-4" />}
        >
          Enregistrer ma fiche
        </Button>
      </form>
    </Card>
  );
};
