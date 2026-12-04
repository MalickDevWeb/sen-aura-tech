/** Barèmes : champs de saisie communs (nombre, tranches montant → taux) et formats d'affichage. */
import React from "react";
import { Plus, Trash2 } from "lucide-react";
import type { ScaleTierDTO } from "@/services/api/contract/domains/baremes.schemas";
import { Button, Input } from "@/shared/ui";
import type { ScaleFieldsProps } from "../types";

export const fcfa = (n: number) => `${n.toLocaleString("fr-FR")} FCFA`;
export const pct = (n: number) => `${n.toLocaleString("fr-FR")} %`;

/** Valeur saisie → texte du champ (« » si absente). */
export const text = (v: unknown) => (v === undefined || v === null ? "" : String(v));
/** Texte saisi → nombre (« 12,5 » accepté) ; vide → absent, signalé par zod (« … doit être un nombre. »). */
export const num = (v: unknown) => {
  const s = text(v).replace(/\s/g, "").replace(",", ".");
  return s === "" ? undefined : Number(s);
};

export const NumberField: React.FC<
  ScaleFieldsProps & { name: string; label: string; suffix?: string; hint?: string; step?: string }
> = ({ values, set, errors, name, label, suffix, hint, step = "1" }) => (
  <Input
    type="number"
    inputMode="decimal"
    name={name}
    label={suffix ? `${label} (${suffix})` : label}
    step={step}
    min="0"
    required
    value={text(values[name])}
    error={errors[name] || undefined}
    hint={hint}
    onChange={(e) => set(name, e.target.value)}
  />
);

export const tiersText = (tiers: ScaleTierDTO[]) =>
  tiers.map((t) => `${pct(t.ratePercent)} dès ${fcfa(t.minFCFA)}`).join(" · ");

type TierRow = { minFCFA: string; ratePercent: string };
export const tierRows = (tiers: ScaleTierDTO[] = []): TierRow[] =>
  tiers.map((t) => ({ minFCFA: String(t.minFCFA), ratePercent: String(t.ratePercent) }));
export const tierInput = (rows: unknown) =>
  (Array.isArray(rows) ? (rows as TierRow[]) : []).map((r) => ({
    minFCFA: num(r.minFCFA),
    ratePercent: num(r.ratePercent),
  }));

/** Tranches « à partir de … FCFA → taux » (1 à 10, premier seuil 0, seuils croissants). */
export const TiersEditor: React.FC<ScaleFieldsProps> = ({ values, set, errors }) => {
  const rows = (values.tiers as TierRow[]) ?? [];
  const update = (i: number, patch: Partial<TierRow>) =>
    set(
      "tiers",
      rows.map((r, j) => (j === i ? { ...r, ...patch } : r)),
    );
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-[13px] font-semibold text-navy-900">Tranches (montant minimum → taux)</legend>
      {rows.map((r, i) => (
        <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-start gap-2">
          <Input
            type="number"
            name={`tiers.${i}.minFCFA`}
            label={i === 0 ? "À partir de (FCFA)" : undefined}
            aria-label={`Seuil de la tranche ${i + 1}`}
            value={r.minFCFA}
            readOnly={i === 0}
            error={errors[`tiers.${i}.minFCFA`] || undefined}
            onChange={(e) => update(i, { minFCFA: e.target.value })}
          />
          <Input
            type="number"
            name={`tiers.${i}.ratePercent`}
            label={i === 0 ? "Taux (%)" : undefined}
            aria-label={`Taux de la tranche ${i + 1}`}
            value={r.ratePercent}
            error={errors[`tiers.${i}.ratePercent`] || undefined}
            onChange={(e) => update(i, { ratePercent: e.target.value })}
          />
          <Button
            variant="ghost"
            size="sm"
            className={i === 0 ? "mt-7" : ""}
            aria-label={`Retirer la tranche ${i + 1}`}
            disabled={i === 0}
            icon={<Trash2 className="h-4 w-4" />}
            onClick={() =>
              set(
                "tiers",
                rows.filter((_, j) => j !== i),
              )
            }
          />
        </div>
      ))}
      {errors.tiers && <p className="text-[12.5px] font-semibold text-danger-500">{errors.tiers}</p>}
      <Button
        variant="outline"
        size="sm"
        icon={<Plus className="h-4 w-4" />}
        disabled={rows.length >= 10}
        onClick={() => set("tiers", [...rows, { minFCFA: "", ratePercent: "" }])}
      >
        Ajouter une tranche
      </Button>
    </fieldset>
  );
};
