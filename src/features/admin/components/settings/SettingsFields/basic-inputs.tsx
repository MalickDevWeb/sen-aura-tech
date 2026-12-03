/** Champs simples des paramètres : interrupteur, nombre, liste, choix multiple. */
import React, { useState } from "react";
import { Plus, X } from "lucide-react";
import { Button, Field, inputClass } from "@/shared/ui";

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
export const ToggleRow: React.FC<{
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}> = ({ label, hint, checked, onChange, disabled }) => {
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
      <Switch
        checked={checked}
        onChange={onChange}
        label={label}
        describedBy={hint ? `${id}-h` : undefined}
        disabled={disabled}
      />
    </div>
  );
};

/* ---------------- Nombre avec unité ---------------- */
export const NumberInput: React.FC<{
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
      <div
        className={`${inputClass} flex items-center gap-2 focus-within:border-navy-900 ${readOnly ? "bg-ink-50" : ""}`}
      >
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
export const ListInput: React.FC<{
  label: string;
  hint?: string;
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
}> = ({ label, hint, value, onChange, placeholder }) => {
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
                <li
                  key={t}
                  className="inline-flex items-center gap-1 rounded-full border border-ink-200 bg-white py-1 pl-3 pr-1 text-[13px] font-medium text-navy-900"
                >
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
export const MultiChoice: React.FC<{
  label: string;
  hint?: string;
  options: string[];
  value: string[];
  onChange: (v: string[]) => void;
}> = ({ label, hint, options, value, onChange }) => {
  const selected = Array.isArray(value) ? value : [];
  return (
    <fieldset>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <legend className="text-[13px] font-semibold text-navy-900">
          {label}{" "}
          <span className="font-normal text-ink-500">
            ({selected.length}/{options.length})
          </span>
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
