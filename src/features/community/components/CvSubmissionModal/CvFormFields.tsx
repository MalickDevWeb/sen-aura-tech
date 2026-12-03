import React from "react";
import { formatSenegalPhone, sanitizeSenegalPhoneInput } from "@/shared/utils/phoneValidator";
import { Input, PhoneInput, Select, Textarea } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { FileField } from "@/shared/components/forms/FormBlocks";
import { LEVELS, SPECIALITIES } from "./constants";
import type { CvSubmissionState } from "./useCvSubmission";

/** Champs du dépôt de CV : identité & contact, profil & expérience, fichier. */
export const CvFormFields: React.FC<{ cv: CvSubmissionState }> = ({ cv }) => {
  const nav = useSiteNav();
  const {
    fullName,
    setFullName,
    email,
    setEmail,
    phone,
    setPhone,
    speciality,
    setSpeciality,
    experienceLevel,
    setExperienceLevel,
    linkedinUrl,
    setLinkedinUrl,
    bioSkills,
    setBioSkills,
    cvFile,
    setCvFile,
    errors,
    clearError,
    fileError,
    setFileError,
    loggedIn,
    handleClose,
  } = cv;
  return (
    <>
      <fieldset className="space-y-4">
        <legend className="mb-3 text-[12px] font-bold uppercase tracking-eyebrow text-gold-700">
          Identité & contact
        </legend>
        <Input
          label="Nom complet"
          name="fullName"
          maxLength={80}
          required
          autoComplete="name"
          placeholder="Ex. : Cheikh Tidiane Diop"
          value={fullName}
          error={errors.fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            clearError("fullName");
          }}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <PhoneInput
            label="Téléphone / WhatsApp"
            name="phone"
            required
            value={phone}
            error={errors.phone}
            onChange={(e) => setPhone(formatSenegalPhone(sanitizeSenegalPhoneInput(e.target.value)))}
          />
          <Input
            label="E-mail"
            name="email"
            maxLength={160}
            type="email"
            required
            autoComplete="email"
            placeholder="prenom.nom@email.com"
            value={email}
            error={errors.email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-3 text-[12px] font-bold uppercase tracking-eyebrow text-gold-700">
          Profil & expérience
        </legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Domaine"
            name="speciality"
            error={errors.speciality}
            value={speciality}
            options={SPECIALITIES}
            onChange={(e) => setSpeciality(e.target.value)}
          />
          <Select
            label="Expérience"
            name="experienceLevel"
            error={errors.experienceLevel}
            value={experienceLevel}
            options={LEVELS}
            onChange={(e) => setExperienceLevel(e.target.value)}
          />
        </div>
        <Input
          label="Profil LinkedIn"
          name="linkedinUrl"
          type="url"
          hint="Facultatif"
          placeholder="https://linkedin.com/in/…"
          value={linkedinUrl}
          error={errors.linkedinUrl}
          onChange={(e) => setLinkedinUrl(e.target.value)}
        />
        <Textarea
          label="Compétences & disponibilité"
          name="bioSkills"
          maxLength={2000}
          error={errors.bioSkills}
          rows={3}
          placeholder="Ex. : React, Node.js, dimensionnement solaire — disponible immédiatement"
          value={bioSkills}
          onChange={(e) => setBioSkills(e.target.value)}
        />
        <FileField
          label="CV (PDF)"
          accept="application/pdf,.pdf"
          file={cvFile}
          onChange={(f) => {
            setCvFile(f);
            setFileError(undefined);
          }}
          error={fileError}
          disabled={!loggedIn}
          placeholder="Joindre mon CV (PDF, 20 Mo max.)"
          hint={
            loggedIn ? (
              "Facultatif"
            ) : (
              <>
                Le dépôt de fichier nécessite un compte.{" "}
                <button
                  type="button"
                  className="font-semibold text-navy-900 underline underline-offset-2"
                  onClick={() => {
                    handleClose();
                    nav.openAuth();
                  }}
                >
                  Se connecter
                </button>{" "}
                (votre saisie est conservée) ou envoyez votre profil sans pièce jointe.
              </>
            )
          }
        />
      </fieldset>
    </>
  );
};
