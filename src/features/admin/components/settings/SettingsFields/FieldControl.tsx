/** Choix du champ selon le type déclaré dans le schéma, et grille de champs. */
import React from "react";
import { Input, Select, Textarea } from "@/shared/ui";
import type { FieldDef, FieldValue } from "../types";
import { fieldError } from "../validation";
import { ListInput, MultiChoice, NumberInput, ToggleRow } from "./basic-inputs";
import { DateTimeInput, ImageInput, ImageListInput } from "./media-inputs";
import { CustomizeButton } from "./CustomizeButton";
import { AcademyCoursePicker } from "./AcademyCoursePicker";

/* ---------------- Rendu d'un champ décrit par le schéma ---------------- */
export const FieldControl: React.FC<{ def: FieldDef; value: FieldValue; onChange: (v: FieldValue) => void }> = ({
  def,
  value,
  onChange,
}) => {
  const label = def.required ? `${def.label} *` : def.label;
  // Règle du champ (shared/validation) : message sous le champ dès que la saisie est invalide.
  const error = fieldError(def, value) ?? undefined;
  const name = def.path;
  switch (def.kind) {
    case "text":
      return (
        <Input
          name={name}
          error={error}
          type={def.type ?? "text"}
          label={label}
          hint={def.hint}
          placeholder={def.placeholder}
          readOnly={def.readOnly}
          value={value ?? ""}
          onChange={(e) => onChange(def.transform ? def.transform(e.target.value) : e.target.value)}
        />
      );
    case "textarea":
      return (
        <Textarea
          name={name}
          error={error}
          label={label}
          hint={def.hint}
          rows={def.rows ?? 3}
          placeholder={def.placeholder}
          readOnly={def.readOnly}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case "number":
      return (
        <NumberInput
          label={label}
          hint={def.hint}
          value={Number(value)}
          onChange={onChange}
          suffix={def.suffix}
          min={def.min}
          max={def.max}
          step={def.step}
          readOnly={def.readOnly}
          name={name}
          error={error}
        />
      );
    case "toggle":
      return (
        <ToggleRow
          label={def.label}
          hint={def.hint}
          checked={!!value}
          onChange={onChange}
          disabled={def.readOnly}
          action={def.customize && <CustomizeButton target={def.customize} label={def.label} />}
        />
      );
    case "select":
      return (
        <Select
          label={label}
          hint={def.hint}
          options={def.options}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case "academy-course":
      return (
        <AcademyCoursePicker label={label} hint={def.hint} error={error} value={value ?? ""} onChange={onChange} />
      );
    case "datetime":
      return <DateTimeInput label={label} hint={def.hint} value={value ?? ""} onChange={onChange} />;
    case "image":
      return (
        <ImageInput
          label={label}
          hint={def.hint}
          value={value ?? ""}
          onChange={onChange}
          folder={def.folder}
          presets={def.presets}
          shape={def.shape}
          name={name}
          invalid={error}
        />
      );
    case "images":
      return (
        <ImageListInput
          label={label}
          hint={def.hint}
          value={Array.isArray(value) ? value : []}
          onChange={onChange}
          folder={def.folder}
          maxItems={def.maxItems}
        />
      );
    case "list":
      return (
        <ListInput
          label={label}
          hint={error ?? def.hint}
          value={value}
          onChange={onChange}
          placeholder={def.placeholder}
        />
      );
    case "multi":
      return <MultiChoice label={label} hint={def.hint} options={def.options} value={value} onChange={onChange} />;
  }
};

/** Grille de champs : 2 colonnes dès 640 px, champs `wide` sur toute la largeur. */
export const FieldGrid: React.FC<{
  fields: FieldDef[];
  read: (def: FieldDef) => FieldValue;
  write: (def: FieldDef, v: FieldValue) => void;
}> = ({ fields, read, write }) => (
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
    {fields.map((def) => (
      <div
        key={def.path}
        className={
          def.wide ||
          def.kind === "image" ||
          def.kind === "images" ||
          def.kind === "academy-course" ||
          def.kind === "multi" ||
          def.kind === "list" ||
          def.kind === "textarea"
            ? "sm:col-span-2"
            : ""
        }
      >
        <FieldControl def={def} value={read(def)} onChange={(v) => write(def, v)} />
      </div>
    ))}
  </div>
);
