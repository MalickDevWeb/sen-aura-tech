/**
 * Validation d'un formulaire avec un schéma zod → erreurs par champ, prêtes pour la prop `error` des champs
 * partagés (Input, Textarea, Select, PhoneInput, PinInput).
 */
import { useCallback, useState } from "react";
import type { z } from "zod";

export type FieldErrors = Record<string, string>;

export type ValidationResult<T> =
  { ok: true; data: T; errors: FieldErrors } | { ok: false; data?: undefined; errors: FieldErrors };

/** Valide des valeurs ; renvoie les données nettoyées (trim, format) ou une erreur par champ (première erreur). */
export function validate<S extends z.ZodTypeAny>(schema: S, values: unknown): ValidationResult<z.output<S>> {
  const res = schema.safeParse(values);
  if (res.success) return { ok: true, data: res.data, errors: {} };
  const errors: FieldErrors = {};
  for (const issue of res.error.issues) {
    const key = issue.path.length ? issue.path.join(".") : "_form";
    if (!errors[key]) errors[key] = issue.message;
  }
  return { ok: false, errors };
}

/**
 * Hook de formulaire : `submit(values, onValid)` valide, affiche les erreurs, met le focus sur le premier champ en
 * erreur (élément portant `name="<champ>"`), et n'appelle `onValid` qu'avec des données valides et nettoyées.
 */
export function useValidatedForm<S extends z.ZodTypeAny>(schema: S) {
  const [errors, setErrors] = useState<FieldErrors>({});

  const clearError = useCallback((field: string) => setErrors((e) => (e[field] ? { ...e, [field]: "" } : e)), []);

  const submit = useCallback(
    async (values: unknown, onValid: (data: z.output<S>) => void | Promise<void>, root?: HTMLElement | null) => {
      const res = validate(schema, values);
      setErrors(res.errors);
      if (!res.ok) {
        const first = Object.keys(res.errors)[0];
        const el = (root ?? document).querySelector<HTMLElement>(`[name="${CSS.escape(first)}"]`);
        el?.focus();
        return false;
      }
      await onValid(res.data);
      return true;
    },
    [schema],
  );

  /** Erreurs renvoyées par le serveur (400 avec `fieldErrors`). */
  const setServerErrors = useCallback((fieldErrors?: FieldErrors | null) => setErrors(fieldErrors ?? {}), []);

  return { errors, submit, clearError, setServerErrors };
}
