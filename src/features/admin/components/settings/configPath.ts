/** Lecture / écriture immuable par chemin pointé ("security.maintenanceMode"). */
import type { FieldValue } from "./types";

export function getAt(obj: FieldValue, path: string): FieldValue {
  return path.split(".").reduce((acc, key) => (acc == null ? undefined : acc[key]), obj);
}

export function setAt<T>(obj: T, path: string, value: FieldValue): T {
  const [head, ...rest] = path.split(".");
  const source = (obj ?? {}) as Record<string, FieldValue>;
  return {
    ...source,
    [head]: rest.length ? setAt(source[head], rest.join("."), value) : value,
  } as T;
}

/** Vrai si les deux valeurs diffèrent (comparaison structurelle). */
export function differs(a: FieldValue, b: FieldValue): boolean {
  return JSON.stringify(a ?? null) !== JSON.stringify(b ?? null);
}
