/** Étape 1 du profil formateur : photo, nom affiché, académie, domaine et disponibilité. */
import React from "react";
import CloudinaryDropzone from "@/shared/components/CloudinaryDropzone";
import { Input, Select } from "@/shared/ui";
import { FormSection, ToggleField } from "@/shared/components/workspace/SpaceKit";
import type { useFormateurProfileForm } from "./useFormateurProfileForm";

export const ProfileIdentitySection: React.FC<{ form: ReturnType<typeof useFormateurProfileForm> }> = ({ form }) => {
  const {
    avatar,
    setAvatar,
    fullName,
    setFullName,
    academyName,
    setAcademyName,
    domain,
    setDomain,
    available,
    setAvailable,
    domains,
    change,
    errors,
    clearError,
  } = form;
  return (
    <FormSection step={1} title="Identité">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[112px_1fr]">
        <div>
          <p className="mb-1 text-[13px] font-semibold text-navy-900">Photo</p>
          <CloudinaryDropzone
            compact
            value={avatar}
            onChange={(url) => {
              setAvatar(url);
              clearError("avatar");
            }}
            folder="sen_aura_formateur_avatars"
            acceptedTypes="image"
            maxSizeMB={5}
            label="Photo"
          />
          {errors.avatar && <p className="mt-1.5 text-[12.5px] text-danger-500">{errors.avatar}</p>}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Nom affiché"
            name="displayName"
            required
            maxLength={80}
            value={fullName}
            onChange={change("displayName", setFullName)}
            error={errors.displayName}
          />
          <Input
            label="Nom de l'académie"
            name="academyName"
            maxLength={120}
            value={academyName}
            onChange={change("academyName", setAcademyName)}
            error={errors.academyName}
            placeholder="Ex. Aminata Sy Academy"
          />
          <Select
            label="Domaine d'enseignement"
            name="domain"
            value={domain}
            onChange={change("domain", setDomain)}
            options={domains}
            error={errors.domain}
          />
          <ToggleField
            label="Disponibilité"
            checked={available}
            onChange={setAvailable}
            onText="Accepte de nouveaux apprenants"
            offText="Sessions complètes"
          />
        </div>
      </div>
    </FormSection>
  );
};
