/** Champs simples des paramètres : interrupteur, nombre, liste, choix multiple. */
import React from "react";
import { Field, inputClass } from "@/shared/ui";

// Listes libres et choix multiples : rangés dans ./list-inputs.tsx
export { ListInput, MultiChoice } from "./list-inputs";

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
  /** Bouton affiché avant l'interrupteur (ex. « Personnaliser ») */
  action?: React.ReactNode;
}> = ({ label, hint, checked, onChange, disabled, action }) => {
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
      <div className="flex shrink-0 items-center gap-3">
        {action}
        <Switch
          checked={checked}
          onChange={onChange}
          label={label}
          describedBy={hint ? `${id}-h` : undefined}
          disabled={disabled}
        />
      </div>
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
