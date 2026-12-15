/** Étape 1 : titre, pôle, niveau, programme et modules. */
import React from "react";
import { hierarchicalCategoryOptions, useSystemConfig } from "@/config/system-config";
import { CategoryManager } from "@/shared/components/CategoryManager";
import { Input, Select, Textarea } from "@/shared/ui";
import { FormSection, TagListInput } from "@/shared/components/workspace/SpaceKit";
import { LEVELS, withCurrent } from "./constants";
import type { CourseUploadFormState } from "./useCourseUploadForm";

export const CourseModuleSection: React.FC<{ f: CourseUploadFormState }> = ({ f }) => {
  const config = useSystemConfig();
  return (
    <FormSection step={1} title="Le module" description="Titre, pôle et niveau tels qu'affichés sur l'Academy.">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          className="sm:col-span-2"
          label="Titre de la formation"
          name="title"
          required
          maxLength={160}
          value={f.title}
          onChange={f.change("title", f.setTitle)}
          placeholder="Ex. Dimensionnement d'une installation solaire autonome"
          error={f.fieldError("title")}
        />
        <div>
          <Select
            label="Pôle / spécialité"
            name="category"
            value={f.category}
            onChange={f.change("category", f.setCategory)}
            options={hierarchicalCategoryOptions(config.categories.academy, f.category)}
            error={f.fieldError("category")}
          />
          <div className="mt-3">
            <CategoryManager scope="academy" onCreated={(created) => f.setCategory(created.label)} />
          </div>
        </div>
        <Select
          label="Niveau"
          name="level"
          value={f.level}
          onChange={f.change("level", f.setLevel)}
          options={withCurrent(LEVELS, f.level)}
          error={f.fieldError("level")}
        />
        <Textarea
          className="sm:col-span-2"
          label="Programme & objectifs"
          name="description"
          rows={4}
          maxLength={5000}
          value={f.description}
          onChange={f.change("description", f.setDescription)}
          placeholder="Compétences acquises, prérequis, travaux pratiques…"
          error={f.fieldError("description")}
        />
        <div className="sm:col-span-2">
          <TagListInput
            label="Modules (dans l'ordre)"
            values={f.curriculum}
            onChange={(v) => {
              f.setCurriculum(v);
              f.clearError("curriculum");
            }}
            placeholder="Ex. Dimensionner les panneaux"
          />
          {f.fieldError("curriculum") && (
            <p className="mt-1.5 text-[12.5px] text-danger-500">{f.fieldError("curriculum")}</p>
          )}
        </div>
      </div>
    </FormSection>
  );
};
