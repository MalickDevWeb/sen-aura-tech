/**
 * Mappeurs — couche anti-corruption entre le serveur et l'interface.
 *
 * Chaque réponse de l'API passe par un mappeur (dans `endpoints/`) avant d'arriver aux écrans :
 * l'interface reçoit TOUJOURS la forme du contrat (`contract/`), quelle que soit la façon dont le serveur l'écrit.
 *
 * Ce que fait chaque lecture de champ :
 *  - nom du champ : camelCase du contrat OU son équivalent snake_case (`priceFCFA` ← `price_fcfa`), + alias déclarés ;
 *  - nombres : accepte « 350000 » (texte, ex. NUMERIC Postgres) ; valeur illisible → valeur par défaut ;
 *  - booléens : true / "true" / 1 ;
 *  - dates : texte conservé tel quel (y compris AAAA-MM-JJ), nombre (epoch) ou Date → ISO ;
 *  - listes : tout ce qui n'est pas une liste devient [] ; les éléments illisibles sont écartés ;
 *  - `null` → `undefined` (champ optionnel) ou valeur par défaut (champ obligatoire).
 *
 * Un mappeur se déclare champ par champ : TypeScript refuse un champ oublié ou inconnu du contrat.
 *
 *   export const toProduct = mapper<ProductDTO>({ id: f.str(), priceFCFA: f.num(), … });
 *   listProducts: () => mapped(request("GET", "/api/db/products"), shape({ products: f.list(toProduct) })),
 */
import type { ApiResult } from "../transport/types";

/** Objet JSON brut reçu du serveur. */
export type Raw = Record<string, unknown>;

/** Lecture d'un champ : reçoit l'objet brut et le nom du champ du contrat. */
export interface Field<T> {
  read(raw: Raw, key: string): T;
  /** Accepte aussi d'autres noms pour ce champ (anciens noms, noms du backend). */
  from(...aliases: string[]): Field<T>;
}

/** Un mappeur : fonction brut → forme du contrat, + sa spécification (pour l'étendre). */
export interface Mapper<T> {
  (raw: unknown): T;
  readonly spec: Spec<T>;
}

/** Un lecteur par champ du contrat, ni plus ni moins. */
export type Spec<T> = { [K in keyof Required<T>]: Field<T[K]> };

/* ------------------------------------------------------------------ */
/* Outils                                                              */
/* ------------------------------------------------------------------ */

export const isRecord = (v: unknown): v is Raw => typeof v === "object" && v !== null && !Array.isArray(v);

/** `priceFCFA` → `price_fcfa`, `lineTotalFCFA` → `line_total_fcfa`, `createdAt` → `created_at`. */
export function snakeCase(key: string): string {
  return key
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1_$2")
    .toLowerCase();
}

function lookup(raw: Raw, key: string, aliases: string[]): unknown {
  for (const k of [key, snakeCase(key), ...aliases]) {
    const v = raw[k];
    if (v !== undefined && v !== null) return v;
  }
  return undefined;
}

function field<T>(convert: (v: unknown) => T, aliases: string[] = []): Field<T> {
  return {
    read: (raw, key) => convert(lookup(raw, key, aliases)),
    from: (...more) => field(convert, [...aliases, ...more]),
  };
}

const toNumber = (v: unknown): number | undefined => {
  if (typeof v === "number") return Number.isFinite(v) ? v : undefined;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v.trim().replace(/\s/g, "").replace(",", "."));
    return Number.isFinite(n) ? n : undefined;
  }
  return undefined;
};

const toBool = (v: unknown): boolean | undefined => {
  if (typeof v === "boolean") return v;
  if (v === 1 || v === "1" || v === "true") return true;
  if (v === 0 || v === "0" || v === "false") return false;
  return undefined;
};

const toText = (v: unknown): string | undefined => {
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  return undefined;
};

const toDate = (v: unknown): string | undefined => {
  if (typeof v === "string") return v.trim() || undefined;
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? undefined : v.toISOString();
  if (typeof v === "number" && Number.isFinite(v)) return new Date(v < 1e12 ? v * 1000 : v).toISOString(); // secondes ou millisecondes
  return undefined;
};

/* ------------------------------------------------------------------ */
/* Lecteurs de champs                                                  */
/* ------------------------------------------------------------------ */

export const f = {
  /** Texte obligatoire (défaut : ""). */
  str: (fallback = ""): Field<string> => field((v) => toText(v) ?? fallback),
  /** Texte optionnel. */
  optStr: (): Field<string | undefined> => field((v) => toText(v)),
  /** Texte ou null explicite (ex. `proUserId: string | null`). */
  nullableStr: (): Field<string | null> => field((v) => toText(v) ?? null),

  /** Nombre obligatoire (défaut : 0) ; accepte un nombre écrit en texte. */
  num: (fallback = 0): Field<number> => field((v) => toNumber(v) ?? fallback),
  optNum: (): Field<number | undefined> => field((v) => toNumber(v)),

  bool: (fallback = false): Field<boolean> => field((v) => toBool(v) ?? fallback),
  optBool: (): Field<boolean | undefined> => field((v) => toBool(v)),

  /** Date (ISO ou AAAA-MM-JJ, conservée telle quelle si c'est déjà du texte). */
  date: (fallback = ""): Field<string> => field((v) => toDate(v) ?? fallback),
  optDate: (): Field<string | undefined> => field((v) => toDate(v)),

  /**
   * Valeur parmi une liste fermée (statuts, rôles…) ; insensible à la casse.
   * Valeur inconnue → `fallback` (l'écran garde un libellé et une couleur connus).
   */
  oneOf: <V extends string>(values: readonly V[], fallback: V): Field<V> =>
    field((v) => {
      const s = toText(v)?.trim();
      if (!s) return fallback;
      return values.find((x) => x === s) ?? values.find((x) => x.toUpperCase() === s.toUpperCase()) ?? fallback;
    }),
  /**
   * Valeur connue remise à la bonne casse (« WAVE » → « wave ») ; valeur inconnue GARDÉE telle quelle
   * (l'écran affiche `LIBELLÉS[x] ?? x` : on montre la vraie valeur plutôt qu'un moyen de paiement inventé).
   * Vide → `fallback`.
   */
  knownOrRaw: <V extends string>(values: readonly V[], fallback: V): Field<V> =>
    field((v) => {
      const s = toText(v)?.trim();
      if (!s) return fallback;
      return (values.find((x) => x === s) ?? values.find((x) => x.toUpperCase() === s.toUpperCase()) ?? s) as V;
    }),
  optOneOf: <V extends string>(values: readonly V[]): Field<V | undefined> =>
    field((v) => {
      const s = toText(v)?.trim();
      if (!s) return undefined;
      return values.find((x) => x === s) ?? values.find((x) => x.toUpperCase() === s.toUpperCase());
    }),

  /** Liste d'objets ; les éléments qui ne sont pas des objets sont écartés. */
  list: <T>(item: Mapper<T>): Field<T[]> =>
    field((v) => (Array.isArray(v) ? v.filter(isRecord).map((x) => item(x)) : [])),
  optList: <T>(item: Mapper<T>): Field<T[] | undefined> =>
    field((v) => (Array.isArray(v) ? v.filter(isRecord).map((x) => item(x)) : undefined)),
  /** Liste de textes (les nombres sont convertis, le reste écarté). */
  strList: (): Field<string[]> =>
    field((v) => (Array.isArray(v) ? v.map(toText).filter((x): x is string => x !== undefined) : [])),
  optStrList: (): Field<string[] | undefined> =>
    field((v) => (Array.isArray(v) ? v.map(toText).filter((x): x is string => x !== undefined) : undefined)),

  /** Objet imbriqué obligatoire (objet vide lu avec les valeurs par défaut s'il manque). */
  obj: <T>(m: Mapper<T>): Field<T> => field((v) => m(isRecord(v) ? v : {})),
  optObj: <T>(m: Mapper<T>): Field<T | undefined> => field((v) => (isRecord(v) ? m(v) : undefined)),
  /** Objet imbriqué ou null explicite (ex. fiche pas encore créée). */
  nullable: <T>(m: Mapper<T>): Field<T | null> => field((v) => (isRecord(v) ? m(v) : null)),

  /** Dictionnaire clé → texte (caractéristiques d'un produit…) : les clés sont gardées telles quelles. */
  strRecord: (): Field<Record<string, string>> =>
    field((v) => {
      const out: Record<string, string> = {};
      if (isRecord(v))
        for (const [k, x] of Object.entries(v)) {
          const t = toText(x);
          if (t !== undefined) out[k] = t;
        }
      return out;
    }),
  optStrRecord: (): Field<Record<string, string> | undefined> =>
    field((v) => {
      if (!isRecord(v)) return undefined;
      const out: Record<string, string> = {};
      for (const [k, x] of Object.entries(v)) {
        const t = toText(x);
        if (t !== undefined) out[k] = t;
      }
      return out;
    }),
  /** Dictionnaire clé → objet mappé (clés conservées). */
  record: <T>(m: Mapper<T>): Field<Record<string, T>> =>
    field((v) => {
      const out: Record<string, T> = {};
      if (isRecord(v)) for (const [k, x] of Object.entries(v)) if (isRecord(x)) out[k] = m(x);
      return out;
    }),

  /**
   * Texte d'une liste ouverte (catégorie, moyen de paiement…) : la valeur du serveur est gardée telle quelle,
   * même hors liste (l'écran affiche alors la valeur brute plutôt qu'un libellé inventé).
   */
  strAs: <V extends string>(fallback = ""): Field<V> => field((v) => (toText(v) ?? fallback) as V),
  optStrAs: <V extends string>(): Field<V | undefined> => field((v) => toText(v) as V | undefined),

  /**
   * Valeur transmise telle quelle (structure libre, ex. réglages JSON du site). À réserver aux données
   * sans forme fixe : tout le reste doit avoir un vrai lecteur.
   */
  passthrough: <T>(): Field<T> => field((v) => v as T),

  /**
   * Champ « valeur ou null explicite » à partir d'un lecteur optionnel : absent ou illisible → null.
   * Ex. `f.orNull(f.optDate())` (date ou null), `f.orNull(f.optNum())`, `f.orNull(f.optOneOf(TYPES))`.
   */
  orNull: <T>(base: Field<T | undefined>): Field<T | null> => ({
    read: (raw, key) => base.read(raw, key) ?? null,
    from: (...aliases) => f.orNull(base.from(...aliases)),
  }),

  /**
   * Lecteur sur mesure : `convert` reçoit la valeur brute du champ (même recherche du nom, mêmes alias `.from()`).
   * À réserver aux formes que les autres lecteurs ne savent pas lire (ex. liste de textes OU d'objets `{ title }`).
   */
  custom: <T>(convert: (v: unknown) => T, base: Field<unknown> = field((v) => v)): Field<T> => ({
    read: (raw, key) => convert(base.read(raw, key)),
    from: (...aliases) => f.custom(convert, base.from(...aliases)),
  }),

  /** Valeur constante, quel que soit le serveur (ex. `kind: "x"` de discrimination). */
  constant: <T>(value: T): Field<T> => field(() => value),
};

/* ------------------------------------------------------------------ */
/* Construction des mappeurs                                           */
/* ------------------------------------------------------------------ */

/** Mappeur d'un type du contrat : un lecteur par champ (TypeScript vérifie la liste). */
export function mapper<T>(spec: Spec<T>): Mapper<T> {
  const entries = Object.entries(spec) as [string, Field<unknown>][];
  const fn = ((raw: unknown) => {
    const src = isRecord(raw) ? raw : {};
    const out: Raw = {};
    for (const [key, reader] of entries) {
      const value = reader.read(src, key);
      if (value !== undefined) out[key] = value; // champ optionnel absent : pas de clé (comme le contrat)
    }
    return out as T;
  }) as Mapper<T>;
  Object.defineProperty(fn, "spec", { value: spec });
  return fn;
}

type FieldValue<F> = F extends Field<infer T> ? T : never;

/** Mappeur d'une enveloppe de réponse (`{ products: [...] }`) dont le type se déduit des lecteurs. */
export function shape<S extends Record<string, Field<any>>>(spec: S): Mapper<{ [K in keyof S]: FieldValue<S[K]> }> {
  return mapper(spec as any) as any;
}

/**
 * Applique un mappeur à la réponse d'un appel. Les échecs passent tels quels (message d'erreur,
 * `fieldErrors` éventuels). Une réponse impossible à lire devient un échec propre, jamais un écran cassé.
 */
export async function mapped<T>(call: Promise<ApiResult<unknown>>, map: (raw: unknown) => T): Promise<ApiResult<T>> {
  const res = await call;
  if (!res.ok || res.data === null || res.data === undefined) return res as ApiResult<T>;
  try {
    return { ...res, data: map(res.data) };
  } catch {
    return {
      ok: false,
      status: res.status,
      data: null,
      error: "Réponse du serveur illisible. Réessayez dans un instant.",
    };
  }
}
