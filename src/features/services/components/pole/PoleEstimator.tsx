/**
 * Simulateur générique d'un pôle : rend les champs décrits dans les données (poles.ts),
 * calcule l'estimation en direct et ouvre la demande de devis préremplie.
 */
import React, { useState } from "react";
import { Check, FileText } from "lucide-react";
import { Button, Card, Field } from "@/shared/ui";
import { formatCurrency } from "@/config/constants";
import type { EstimatorField, EstimatorValues, PoleEstimator as Estimator } from "./poles";

const optionClass = (active: boolean) =>
  `rounded-xl border px-3.5 py-2.5 text-left text-[13.5px] transition-colors ${
    active
      ? "border-navy-900 bg-navy-50 font-semibold text-navy-900"
      : "border-ink-200 bg-white text-ink-700 hover:border-navy-300"
  }`;

const FieldControl: React.FC<{
  field: EstimatorField;
  value: EstimatorValues[string];
  onChange: (v: EstimatorValues[string]) => void;
}> = ({ field, value, onChange }) => {
  if (field.kind === "range") {
    const n = Number(value);
    return (
      <Field
        label={
          <span className="flex items-baseline justify-between gap-3">
            <span>{field.label}</span>
            <span className="text-[15px] font-extrabold text-navy-900">
              {n.toLocaleString("fr-FR")} {field.unit}
            </span>
          </span>
        }
        hint={field.hint}
      >
        {(id, d) => (
          <input
            id={id}
            aria-describedby={d}
            type="range"
            min={field.min}
            max={field.max}
            step={field.step ?? 1}
            value={n}
            onChange={(e) => onChange(Number(e.target.value))}
            className="h-2 w-full cursor-pointer accent-gold-500"
          />
        )}
      </Field>
    );
  }

  const isMulti = field.kind === "multi";
  const selected = isMulti ? (Array.isArray(value) ? value : []) : [String(value)];
  const options = isMulti
    ? field.options.map((o) => ({ value: o, label: o, hint: undefined as string | undefined }))
    : field.options;
  const toggle = (v: string) =>
    onChange(isMulti ? (selected.includes(v) ? selected.filter((s) => s !== v) : [...selected, v]) : v);

  return (
    <fieldset>
      <legend className="mb-2 text-[13px] font-semibold text-navy-900">
        {field.label}
        {isMulti && <span className="font-normal text-ink-500"> · {selected.length} sélectionné(s)</span>}
      </legend>
      <div className={`grid gap-2 ${isMulti ? "sm:grid-cols-2" : "grid-cols-2 sm:grid-cols-3"}`}>
        {options.map((o) => {
          const active = selected.includes(o.value);
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(o.value)}
              className={`${optionClass(active)} flex items-start gap-2`}
            >
              {isMulti && (
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${active ? "border-navy-900 bg-navy-900 text-on-strong" : "border-ink-300"}`}
                >
                  {active && <Check className="h-3 w-3" strokeWidth={3} />}
                </span>
              )}
              <span className="min-w-0">
                <span className="block leading-snug">{o.label}</span>
                {o.hint && <span className="mt-0.5 block text-[12px] font-normal text-ink-500">{o.hint}</span>}
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
};

export const PoleEstimator: React.FC<{
  estimator: Estimator;
  currency: "FCFA" | "EUR";
  onQuote: (title: string) => void;
}> = ({ estimator, currency, onQuote }) => {
  const [values, setValues] = useState<EstimatorValues>(estimator.initial);
  const fmt = (n: number) => formatCurrency(Math.round(n), currency);
  const result = estimator.compute(values, fmt);

  return (
    <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
      <Card padding="lg" className="space-y-6">
        <div>
          <h3 className="text-[18px] font-bold text-navy-900">{estimator.title}</h3>
          <p className="mt-1 text-[14px] text-ink-600">{estimator.subtitle}</p>
        </div>
        {estimator.fields.map((f) => (
          <FieldControl
            key={f.id}
            field={f}
            value={values[f.id]}
            onChange={(v) => setValues((prev) => ({ ...prev, [f.id]: v }))}
          />
        ))}
      </Card>

      <Card padding="lg" className="flex flex-col border-gold-200 bg-gold-50/60 lg:sticky lg:top-24 lg:self-start">
        <p className="text-[12.5px] font-bold uppercase tracking-[0.08em] text-gold-700">{estimator.resultLabel}</p>
        {result.amountFcfa !== undefined && (
          <p
            className="mt-2 font-display text-[30px] font-extrabold leading-tight text-navy-900 lg:text-[34px]"
            aria-live="polite"
          >
            {fmt(result.amountFcfa)}
          </p>
        )}
        <dl className="mt-4 divide-y divide-gold-200/70 text-[13.5px]">
          {result.lines.map((l) => (
            <div
              key={l.label}
              className={result.amountFcfa !== undefined ? "flex items-start justify-between gap-4 py-2.5" : "py-2.5"}
            >
              <dt className="text-ink-600">{l.label}</dt>
              <dd
                className={`font-semibold text-navy-900 ${result.amountFcfa !== undefined ? "whitespace-nowrap text-right" : "mt-0.5"}`}
              >
                {l.value}
              </dd>
            </div>
          ))}
        </dl>
        {result.amountFcfa !== undefined && (
          <p className="mt-3 text-[12px] text-ink-500">
            Estimation indicative HT, confirmée après visite ou échange technique.
          </p>
        )}
        <Button
          variant="secondary"
          size="lg"
          fullWidth
          className="mt-5"
          icon={<FileText className="h-4 w-4" />}
          onClick={() => onQuote(result.quoteTitle)}
        >
          {estimator.cta}
        </Button>
      </Card>
    </div>
  );
};
