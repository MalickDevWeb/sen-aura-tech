/**
 * Règles de validation réutilisables (zod) — UNE source pour :
 *   1. les formulaires (messages d'erreur sous chaque champ) ;
 *   2. le contrat API (le backend Rust revalide chaque requête avec les mêmes règles et les mêmes messages,
 *      400 si invalide, et utilise des requêtes paramétrées).
 *
 * Rappel sécurité : la validation côté navigateur améliore la saisie et filtre l'évident, mais ne protège pas
 * à elle seule d'une injection (SQL, XSS…) : le serveur doit TOUJOURS revalider et ne jamais concaténer
 * une saisie dans une requête SQL.
 */
import { z } from "zod";

/** Caractères de contrôle (sauf saut de ligne / tabulation dans les textes longs). */
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
/**
 * Balises HTML / scripts : refusés dans tous les champs texte (le site n'accepte que du texte brut). Les attributs
 * `onclick=`… sont reconnus par leur nom exact : « Montant = 150 000 » ou « onduleur = 5 kVA » restent du texte.
 * Même motif côté serveur (kernel `texte.rs`).
 */
const HTML_TAG =
  /<\s*\/?\s*[a-z!][^>]*>|javascript:|\bon(?:abort|animation[a-z]*|auxclick|before[a-z]+|blur|cancel|canplay[a-z]*|change|click|close|contextmenu|copy|cut|dblclick|drag[a-z]*|drop|ended|error|focus[a-z]*|hashchange|input|invalid|key[a-z]+|load[a-z]*|message|mouse[a-z]+|page[a-z]+|paste|pause|play[a-z]*|pointer[a-z]+|popstate|reset|resize|scroll[a-z]*|select[a-z]*|show|storage|submit|toggle|touch[a-z]+|transition[a-z]*|unload|wheel|begin|end|repeat)\s*=/i;
/** Séquences typiques d'injection SQL : refusées dans les champs courts (noms, titres, codes…). */
const SQL_PATTERN =
  /(--|\/\*|\*\/|;\s*(drop|delete|insert|update|alter|truncate|exec)\b|\bunion\s+select\b|\bor\s+1\s*=\s*1\b|'\s*or\s*'1'\s*=\s*'1)/i;

const clean = (v: string) => v.replace(CONTROL_CHARS, "").replace(/\s+/g, " ").trim();
/** Apostrophes et tirets typographiques (iPhone : « N’Diaye ») ramenés à ' et - : comme le serveur. */
const plainPunctuation = (v: string) => v.replace(/[\u2018\u2019\u02BC\u2032]/g, "'").replace(/[\u2010\u2011]/g, "-");
const cleanMultiline = (v: string) =>
  v
    .replace(CONTROL_CHARS, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

const noHtml = (label: string) => (v: string) =>
  !HTML_TAG.test(v) || `${label} : le code HTML ou les scripts ne sont pas autorisés.`;
const noSql = (label: string) => (v: string) =>
  !SQL_PATTERN.test(v) || `${label} contient des caractères non autorisés.`;

function guarded<T extends z.ZodTypeAny>(schema: T, checks: ((v: string) => true | string)[]): T {
  return schema.superRefine((v: unknown, ctx) => {
    if (typeof v !== "string") return;
    for (const check of checks) {
      const result = check(v);
      if (result !== true) {
        ctx.addIssue({ code: "custom", message: result });
        return;
      }
    }
  }) as unknown as T;
}

/** Texte court sur une ligne (titre, ville, entreprise…). */
export const shortText = (label: string, { min = 2, max = 120, required = true } = {}) => {
  const base = z
    .string({ message: `${label} est obligatoire.` })
    .transform(clean)
    .pipe(
      required
        ? z.string().min(min, `${label} : ${min} caractères minimum.`).max(max, `${label} : ${max} caractères maximum.`)
        : z.string().max(max, `${label} : ${max} caractères maximum.`),
    );
  return guarded(base, [noHtml(label), noSql(label)]);
};

/** Texte long (description, message, présentation). Retours à la ligne autorisés, HTML refusé. */
export const longText = (label: string, { min = 10, max = 3000, required = true } = {}) => {
  const base = z
    .string({ message: `${label} est obligatoire.` })
    .transform(cleanMultiline)
    .pipe(
      required
        ? z.string().min(min, `${label} : ${min} caractères minimum.`).max(max, `${label} : ${max} caractères maximum.`)
        : z.string().max(max, `${label} : ${max} caractères maximum.`),
    );
  return guarded(base, [noHtml(label)]);
};

/** Nom de personne : lettres (accents compris), espaces, apostrophes, tirets. */
export const personName = (label = "Le nom") =>
  z
    .string({ message: `${label} est obligatoire.` })
    .transform((v) => plainPunctuation(clean(v)))
    .pipe(
      z
        .string()
        .min(2, `${label} : 2 caractères minimum.`)
        .max(80, `${label} : 80 caractères maximum.`)
        .regex(
          /^[\p{L}][\p{L}\p{M}' .-]*$/u,
          `${label} ne doit contenir que des lettres, espaces, apostrophes ou tirets.`,
        ),
    );

/** E-mail (optionnel par défaut). */
export const email = ({ required = false } = {}) => {
  const e = z
    .string()
    .transform((v) => v.trim().toLowerCase())
    .pipe(z.string().max(160, "E-mail trop long.").email("Adresse e-mail invalide."));
  return required ? e : z.union([z.literal("").transform(() => undefined), e]).optional();
};

/** Téléphone sénégalais : 9 chiffres, préfixes 70/75/76/77/78/33. Renvoie « +221 XX XXX XX XX ». */
export const phoneSN = (label = "Le téléphone") =>
  z
    .string({ message: `${label} est obligatoire.` })
    .transform((v) => v.replace(/\D/g, "").replace(/^(00)?221/, ""))
    .pipe(
      z
        .string()
        .regex(
          /^(70|71|75|76|77|78|33)\d{7}$/,
          `${label} doit être un numéro sénégalais valide (9 chiffres, ex. 77 123 45 67).`,
        ),
    )
    .transform((d) => `+221 ${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5, 7)} ${d.slice(7, 9)}`);

/** Code PIN à 4 chiffres, sans suite triviale. */
export const pin = z
  .string({ message: "Le code PIN est obligatoire." })
  .regex(/^\d{4}$/, "Le code PIN doit contenir exactement 4 chiffres.")
  .refine(
    (v) => !/^(\d)\1{3}$/.test(v) && !["1234", "4321", "0123", "9876"].includes(v),
    "Choisissez un code PIN moins prévisible.",
  );

/** Montant en FCFA (entier positif, plafond de sécurité). */
export const amountFCFA = (label = "Le montant", { min = 0, max = 1_000_000_000 } = {}) =>
  z.coerce
    .number({ message: `${label} doit être un nombre.` })
    .int(`${label} doit être un nombre entier.`)
    .min(min, `${label} : minimum ${min.toLocaleString("fr-FR")} FCFA.`)
    .max(max, `${label} : maximum ${max.toLocaleString("fr-FR")} FCFA.`);

/** Quantité / nombre entier borné. */
export const intRange = (label: string, min: number, max: number) =>
  z.coerce
    .number({ message: `${label} doit être un nombre.` })
    .int(`${label} doit être un nombre entier.`)
    .min(min, `${label} : minimum ${min}.`)
    .max(max, `${label} : maximum ${max}.`);

/** Lien web (https uniquement). */
export const httpsUrl = (label = "Le lien", { required = false } = {}) => {
  const u = z
    .string()
    .trim()
    .max(500, `${label} est trop long.`)
    .url(`${label} doit être une adresse web valide.`)
    .refine((v) => v.startsWith("https://"), `${label} doit commencer par https://`);
  return required ? u : z.union([z.literal("").transform(() => undefined), u]).optional();
};

/** Valeur choisie dans une liste fermée (select). */
export const oneOf = <T extends readonly [string, ...string[]]>(values: T, label = "Ce choix") =>
  z.enum(values, { message: `${label} n'est pas valide.` });

/** Identifiant technique (référence, matricule…) : lettres, chiffres, tirets. */
export const code = (label = "Le code", { min = 3, max = 40 } = {}) =>
  z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      new RegExp(`^[A-Z0-9-]{${min},${max}}$`),
      `${label} n'est pas valide (lettres, chiffres et tirets uniquement).`,
    );

/** Date (AAAA-MM-JJ ou ISO) dans le futur. */
export const futureDate = (label = "La date") =>
  z
    .string({ message: `${label} est obligatoire.` })
    .refine((v) => !Number.isNaN(Date.parse(v)), `${label} n'est pas valide.`)
    .refine((v) => Date.parse(v) >= new Date().setHours(0, 0, 0, 0), `${label} doit être aujourd'hui ou plus tard.`);

/** Liste de petits textes (compétences, tags…). */
export const tagList = (label: string, { max = 15, itemMax = 40 } = {}) =>
  z.array(shortText(label, { min: 1, max: itemMax })).max(max, `${label} : ${max} éléments maximum.`);

/** Fichier : type et taille (Mo). */
export const fileRule = (accept: string[], maxMb: number, label = "Le fichier") =>
  z
    .custom<File>((f) => typeof File !== "undefined" && f instanceof File, `${label} est obligatoire.`)
    .refine(
      (f) => accept.some((t) => (t.endsWith("/*") ? f.type.startsWith(t.slice(0, -1)) : f.type === t)),
      `${label} : format non accepté.`,
    )
    .refine((f) => f.size <= maxMb * 1024 * 1024, `${label} : ${maxMb} Mo maximum.`);
