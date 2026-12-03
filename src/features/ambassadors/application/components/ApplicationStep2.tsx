import React from "react";
import { Plus, X } from "lucide-react";
import { Button, Field, Input, Textarea, inputClass } from "@/shared/ui";
import type { ApplicationStepProps } from "./ApplicationStep1";

interface ApplicationStep2Props extends ApplicationStepProps {
  skillInput: string;
  setSkillInput: (val: string) => void;
  handleAddSkill: () => void;
  handleRemoveSkill: (skill: string) => void;
}

/** Étape 2 — profil professionnel et compétences. */
export const ApplicationStep2: React.FC<ApplicationStep2Props> = ({
  formData,
  errors,
  update,
  skillInput,
  setSkillInput,
  handleAddSkill,
  handleRemoveSkill,
}) => (
  <div className="space-y-4">
    <Input
      name="profession"
      label="Profession / poste actuel"
      required
      value={formData.profession}
      onChange={(e) => update("profession", e.target.value)}
      error={errors.profession}
      placeholder="Commercial B2B, consultant, chef d'entreprise, ingénieur…"
    />
    <Textarea
      name="experience"
      label="Résumé de votre expérience"
      required
      rows={3}
      value={formData.experience}
      onChange={(e) => update("experience", e.target.value)}
      error={errors.experience}
      placeholder="Ex. 5 ans de vente de solutions informatiques auprès des PME à Dakar."
    />

    <Field
      label="Compétences et atouts"
      hint="Appuyez sur Entrée ou « Ajouter » pour chaque compétence (15 maximum)."
      error={errors.skills}
    >
      {(id, d) => (
        <div className="flex gap-2">
          <input
            id={id}
            aria-describedby={d}
            name="skills"
            value={skillInput}
            onChange={(e) => setSkillInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddSkill();
              }
            }}
            placeholder="Négociation, réseau local, IT…"
            className={inputClass}
          />
          <Button variant="soft" onClick={handleAddSkill} icon={<Plus className="h-4 w-4" />} className="shrink-0">
            Ajouter
          </Button>
        </div>
      )}
    </Field>
    {formData.skills.length > 0 && (
      <ul className="flex flex-wrap gap-2" aria-label="Compétences ajoutées">
        {formData.skills.map((sk) => (
          <li
            key={sk}
            className="inline-flex items-center gap-1 rounded-full bg-navy-50 py-1 pl-3 pr-1 text-[13px] font-medium text-navy-900"
          >
            {sk}
            <button
              type="button"
              onClick={() => handleRemoveSkill(sk)}
              aria-label={`Retirer ${sk}`}
              className="rounded-full p-1 text-ink-500 hover:bg-white hover:text-navy-900"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
      </ul>
    )}

    <div className="grid gap-4 sm:grid-cols-2">
      <Input
        name="linkedinUrl"
        label="Profil LinkedIn"
        type="url"
        value={formData.linkedinUrl}
        onChange={(e) => update("linkedinUrl", e.target.value)}
        error={errors.linkedinUrl}
        placeholder="https://linkedin.com/in/…"
        hint="Facultatif"
      />
      <Input
        name="portfolioUrl"
        label="Portfolio / site web"
        type="url"
        value={formData.portfolioUrl}
        onChange={(e) => update("portfolioUrl", e.target.value)}
        error={errors.portfolioUrl}
        placeholder="https://…"
        hint="Facultatif"
      />
    </div>
  </div>
);
