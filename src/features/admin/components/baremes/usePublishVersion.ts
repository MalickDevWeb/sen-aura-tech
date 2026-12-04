/**
 * Publication d'une nouvelle version d'un barème : date « à partir du … » (aujourd'hui = maintenant), champs du
 * barème validés par le schéma zod du contrat, puis envoi. Refus du serveur : 400 (champs), 409 (une version plus
 * récente existe : recharger), 422 (date passée) — messages du contrat.
 */
import { useState } from "react";
import { isPastValidFrom, type ScaleVersionDTO } from "@/services/api/contract/domains/baremes.schemas";
import { validate, type FieldErrors } from "@/shared/validation";
import type { ScaleDefinition, ScaleFormValues } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");
/** Date du jour (AAAA-MM-JJ, heure locale). */
export const todayInput = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/** « Aujourd'hui » = maintenant (jamais rétroactif) ; autre jour = à minuit, heure locale. */
export function validFromOf(day: string): string {
  if (!day || day === todayInput()) return new Date().toISOString();
  const d = new Date(`${day}T00:00:00`);
  return Number.isNaN(d.getTime()) ? day : d.toISOString();
}

export function usePublishVersion<V extends ScaleVersionDTO>(def: ScaleDefinition<V>, onPublished: (v: V) => void) {
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState(todayInput);
  const [values, setValues] = useState<ScaleFormValues>({});
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const [busy, setBusy] = useState(false);

  const start = (current: V | null) => {
    setDay(todayInput());
    setValues(def.initial(current));
    setErrors({});
    setError("");
    setConflict(false);
    setOpen(true);
  };

  const set = (key: string, value: unknown) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== key && !k.startsWith(`${key}.`))));
  };

  const submit = async (scope?: string) => {
    setError("");
    const validFrom = validFromOf(day);
    if (isPastValidFrom(validFrom)) return setErrors({ validFrom: def.pastMessage });
    const checked = validate(def.schema, def.toInput(values, { validFrom, scope }));
    setErrors(checked.errors);
    if (!checked.ok) return;
    setBusy(true);
    try {
      const res = await def.publish(checked.data as never);
      if (res.ok && res.data) {
        setOpen(false);
        return onPublished(res.data.item);
      }
      const fieldErrors = (res.data as { fieldErrors?: FieldErrors } | null)?.fieldErrors;
      if (fieldErrors) setErrors(fieldErrors);
      setConflict(res.status === 409);
      if (res.status === 422) setErrors({ validFrom: res.error || def.pastMessage });
      setError(res.error || "Version non publiée.");
    } finally {
      setBusy(false);
    }
  };

  return { open, close: () => setOpen(false), start, day, setDay, values, set, errors, error, conflict, busy, submit };
}

export type PublishVersionState<V extends ScaleVersionDTO> = ReturnType<typeof usePublishVersion<V>>;
