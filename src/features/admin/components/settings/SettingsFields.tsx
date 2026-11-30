/**
 * Lignes de formulaire de la Configuration : un seul rendu par type de champ
 * (texte, zone de texte, nombre, interrupteur, liste, choix multiple, date, image).
 */
import React, { useRef, useState } from "react";
import { ImageIcon, Plus, Upload, X } from "lucide-react";
import { Button, Field, Input, Select, Textarea, inputClass } from "@/shared/ui";
import { uploadToCloudinary } from "@/services/api/cloudinary";
import type { FieldDef, FieldValue } from "./types";
import { fieldError } from "./validation";

/* ---------------- Interrupteur ---------------- */
export const Switch: React.FC<{
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  id?: string;
  describedBy?: string;
}> = ({ checked, onChange, label, disabled, id, describedBy }) => (
  <button
    id={id}
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    aria-describedby={describedBy}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500 disabled:opacity-50 ${
      checked ? "bg-navy-900" : "bg-ink-200"
    }`}
  >
    <span
      aria-hidden="true"
      className={`inline-block h-5 w-5 rounded-full bg-white shadow-card transition-transform ${checked ? "translate-x-[22px]" : "translate-x-0.5"}`}
    />
  </button>
);

/** Interrupteur avec libellé et aide, présenté comme une ligne encadrée. */
export const ToggleRow: React.FC<{ label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }> = ({
  label,
  hint,
  checked,
  onChange,
  disabled,
}) => {
  const id = React.useId();
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-ink-100 bg-ink-50 px-4 py-3">
      <div className="min-w-0">
        <p id={`${id}-l`} className="text-[13.5px] font-semibold text-navy-900">
          {label}
        </p>
        {hint && (
          <p id={`${id}-h`} className="mt-0.5 text-[12.5px] text-ink-600">
            {hint}
          </p>
        )}
      </div>
      <Switch checked={checked} onChange={onChange} label={label} describedBy={hint ? `${id}-h` : undefined} disabled={disabled} />
    </div>
  );
};

/* ---------------- Nombre avec unité ---------------- */
const NumberInput: React.FC<{
  label: string;
  hint?: string;
  value: number;
  onChange: (v: number) => void;
  suffix?: string;
  min?: number;
  max?: number;
  step?: number;
  readOnly?: boolean;
  name?: string;
  error?: string;
}> = ({ label, hint, value, onChange, suffix, min, max, step, readOnly, name, error }) => (
  <Field label={label} hint={hint} error={error}>
    {(id, d) => (
      <div className={`${inputClass} flex items-center gap-2 focus-within:border-navy-900 ${readOnly ? "bg-ink-50" : ""}`}>
        <input
          id={id}
          name={name}
          aria-invalid={!!error || undefined}
          aria-describedby={d}
          type="number"
          inputMode="decimal"
          value={Number.isFinite(value) ? value : 0}
          min={min}
          max={max}
          step={step ?? "any"}
          readOnly={readOnly}
          onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
          className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-navy-900 focus:outline-none"
        />
        {suffix && <span className="shrink-0 text-[13px] font-semibold text-ink-500">{suffix}</span>}
      </div>
    )}
  </Field>
);

/* ---------------- Liste libre de valeurs (technologies…) ---------------- */
const ListInput: React.FC<{ label: string; hint?: string; value: string[]; onChange: (v: string[]) => void; placeholder?: string }> = ({
  label,
  hint,
  value,
  onChange,
  placeholder,
}) => {
  const [draft, setDraft] = useState("");
  const items = Array.isArray(value) ? value : [];
  const add = () => {
    const v = draft.trim();
    if (v && !items.includes(v)) onChange([...items, v]);
    setDraft("");
  };
  return (
    <Field label={label} hint={hint}>
      {(id, d) => (
        <div>
          <div className="flex gap-2">
            <input
              id={id}
              aria-describedby={d}
              value={draft}
              placeholder={placeholder ?? "Ajouter une valeur"}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  add();
                }
              }}
              className={inputClass}
            />
            <Button variant="soft" size="md" icon={<Plus className="h-4 w-4" />} onClick={add} disabled={!draft.trim()}>
              Ajouter
            </Button>
          </div>
          {items.length > 0 && (
            <ul className="mt-2.5 flex flex-wrap gap-2">
              {items.map((t) => (
                <li key={t} className="inline-flex items-center gap-1 rounded-full border border-ink-200 bg-white py-1 pl-3 pr-1 text-[13px] font-medium text-navy-900">
                  {t}
                  <button
                    type="button"
                    onClick={() => onChange(items.filter((x) => x !== t))}
                    aria-label={`Retirer ${t}`}
                    className="flex h-6 w-6 items-center justify-center rounded-full text-ink-500 hover:bg-ink-100 hover:text-danger-500"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Field>
  );
};

/* ---------------- Choix multiple parmi une liste fixe (régions…) ---------------- */
const MultiChoice: React.FC<{ label: string; hint?: string; options: string[]; value: string[]; onChange: (v: string[]) => void }> = ({
  label,
  hint,
  options,
  value,
  onChange,
}) => {
  const selected = Array.isArray(value) ? value : [];
  return (
    <fieldset>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <legend className="text-[13px] font-semibold text-navy-900">
          {label} <span className="font-normal text-ink-500">({selected.length}/{options.length})</span>
        </legend>
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={() => onChange([...options])}>
            Tout
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onChange([])}>
            Aucune
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = selected.includes(o);
          return (
            <button
              key={o}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? selected.filter((x) => x !== o) : [...selected, o])}
              className={`inline-flex h-9 items-center rounded-full px-4 text-[13px] font-semibold transition-colors ${
                on ? "bg-navy-900 text-on-strong" : "border border-ink-200 bg-white text-ink-600 hover:bg-ink-100"
              }`}
            >
              {o}
            </button>
          );
        })}
      </div>
      {hint && <p className="mt-2 text-[12.5px] text-ink-600">{hint}</p>}
    </fieldset>
  );
};

/* ---------------- Date et heure ---------------- */
function toLocalInput(value: string): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export const DateTimeInput: React.FC<{ label: string; hint?: string; value: string; onChange: (iso: string) => void }> = ({ label, hint, value, onChange }) => (
  <Input
    type="datetime-local"
    label={label}
    hint={hint}
    value={toLocalInput(value)}
    onChange={(e) => {
      const d = new Date(e.target.value);
      onChange(e.target.value && !Number.isNaN(d.getTime()) ? d.toISOString() : "");
    }}
  />
);

/* ---------------- Image : URL, import Cloudinary, modèles ---------------- */
const ImageInput: React.FC<{
  label: string;
  hint?: string;
  value: string;
  onChange: (url: string) => void;
  folder: string;
  presets?: { label: string; url: string }[];
  shape?: "square" | "wide";
  name?: string;
  invalid?: string | null;
}> = ({ label, hint, value, onChange, folder, presets, shape = "square", name, invalid }) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ percent: number; stage: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File) => {
    setError(null);
    setProgress({ percent: 0, stage: "Préparation…" });
    try {
      const res = await uploadToCloudinary(file, folder, "image", (percent, stage) => setProgress({ percent, stage }));
      if (!res.success || !res.secure_url) throw new Error(res.message || "Import refusé");
      onChange(res.secure_url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import impossible. Réessayez.");
    } finally {
      setProgress(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div>
      <p className="mb-1 text-[13px] font-semibold text-navy-900">{label}</p>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div
          className={`flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-ink-200 bg-ink-50 text-ink-400 ${
            shape === "wide" ? "h-24 w-full sm:w-40" : "h-24 w-24"
          }`}
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" referrerPolicy="no-referrer" className={`h-full w-full ${shape === "wide" ? "object-cover" : "object-contain"}`} />
          ) : (
            <ImageIcon className="h-7 w-7" aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <input
            type="url"
            name={name}
            aria-invalid={!!invalid || undefined}
            aria-label={`${label} — adresse de l'image`}
            value={value || ""}
            placeholder="https://…"
            onChange={(e) => onChange(e.target.value)}
            className={inputClass}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" icon={<Upload className="h-4 w-4" />} loading={!!progress} onClick={() => fileRef.current?.click()}>
              {progress ? `${progress.stage} ${progress.percent}%` : "Importer une image"}
            </Button>
            {value && (
              <Button variant="ghost" size="sm" icon={<X className="h-4 w-4" />} onClick={() => onChange("")}>
                Retirer
              </Button>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void upload(f);
              }}
            />
          </div>
          {(error || invalid) && (
            <p role="alert" className="text-[12.5px] text-danger-500">
              {error || invalid}
            </p>
          )}
          {hint && !error && !invalid && <p className="text-[12.5px] text-ink-600">{hint}</p>}
        </div>
      </div>
      {presets && presets.length > 0 && (
        <div className="mt-3">
          <p className="mb-1.5 text-[12.5px] font-semibold text-ink-600">Ou choisir un modèle</p>
          <div className="flex flex-wrap gap-2">
            {presets.map((p) => (
              <button
                key={p.url}
                type="button"
                title={p.label}
                aria-label={p.label}
                aria-pressed={value === p.url}
                onClick={() => onChange(p.url)}
                className={`h-12 w-12 overflow-hidden rounded-lg border-2 transition-colors ${value === p.url ? "border-gold-500" : "border-transparent hover:border-ink-200"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------------- Rendu d'un champ décrit par le schéma ---------------- */
export const FieldControl: React.FC<{ def: FieldDef; value: FieldValue; onChange: (v: FieldValue) => void }> = ({ def, value, onChange }) => {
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
      return <ToggleRow label={def.label} hint={def.hint} checked={!!value} onChange={onChange} disabled={def.readOnly} />;
    case "select":
      return <Select label={label} hint={def.hint} options={def.options} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />;
    case "datetime":
      return <DateTimeInput label={label} hint={def.hint} value={value ?? ""} onChange={onChange} />;
    case "image":
      return <ImageInput label={label} hint={def.hint} value={value ?? ""} onChange={onChange} folder={def.folder} presets={def.presets} shape={def.shape} name={name} invalid={error} />;
    case "list":
      return <ListInput label={label} hint={error ?? def.hint} value={value} onChange={onChange} placeholder={def.placeholder} />;
    case "multi":
      return <MultiChoice label={label} hint={def.hint} options={def.options} value={value} onChange={onChange} />;
  }
};

/** Grille de champs : 2 colonnes dès 640 px, champs `wide` sur toute la largeur. */
export const FieldGrid: React.FC<{ fields: FieldDef[]; read: (def: FieldDef) => FieldValue; write: (def: FieldDef, v: FieldValue) => void }> = ({
  fields,
  read,
  write,
}) => (
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
    {fields.map((def) => (
      <div key={def.path} className={def.wide || def.kind === "image" || def.kind === "multi" || def.kind === "list" || def.kind === "textarea" ? "sm:col-span-2" : ""}>
        <FieldControl def={def} value={read(def)} onChange={(v) => write(def, v)} />
      </div>
    ))}
  </div>
);
