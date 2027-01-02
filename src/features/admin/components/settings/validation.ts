/**
 * Validation de la Configuration (même règles côté navigateur et côté serveur) :
 * - chaque champ décrit par le schéma des paramètres reçoit une règle de `@/shared/validation`
 *   (texte court / long sans HTML ni script, e-mail, téléphone sénégalais, lien https:// ou chemin « / », nombre borné) ;
 * - la configuration complète est revalidée avec `siteConfigSchema` (contrat admin), que le serveur applique aussi
 *   à PUT /api/admin/config.
 */
import { email, longText, phoneSN, shortText, validate, z } from "@/shared/validation";
import { siteConfigSchema } from "@/services/api/contract/domains/admin";
import { getAt } from "./configPath";
import type { FieldDef, FieldValue, SectionDef } from "./types";

const SAFE_LINK = /^(https:\/\/|\/(?!\/)|mailto:|tel:|#)/i;

const link = (label: string, httpsOnly = false) =>
  z
    .string()
    .trim()
    .max(2000, `${label} : lien trop long.`)
    .refine(
      (v) => (httpsOnly ? /^https:\/\//i.test(v) : SAFE_LINK.test(v) || v.startsWith("data:image/")),
      httpsOnly ? `${label} doit commencer par https://.` : `${label} doit commencer par https:// ou /.`,
    );

/** Règle d'un champ (null = pas de saisie libre à valider : interrupteur, choix fermé, date). */
export function fieldSchema(def: FieldDef): z.ZodTypeAny | null {
  const label = def.label;
  const optional = <T extends z.ZodTypeAny>(s: T) => (def.required ? s : z.union([z.literal(""), s]).optional());
  switch (def.kind) {
    case "text":
      if (def.type === "email") return def.required ? email({ required: true }) : email();
      if (def.type === "tel") return optional(phoneSN(label));
      if (def.type === "url") return optional(link(label, def.httpsOnly));
      return shortText(label, { min: def.required ? 1 : 0, max: 300, required: !!def.required });
    case "textarea":
      return longText(label, { min: def.required ? 2 : 0, max: 5000, required: !!def.required });
    case "image":
      return optional(link(label));
    case "images":
      return z
        .array(link(label, true))
        .max(def.maxItems ?? 8, `${label} : ${def.maxItems ?? 8} images maximum.`)
        .optional();
    case "number": {
      let n = z.coerce
        .number({ message: `${label} doit être un nombre.` })
        .refine(Number.isFinite, `${label} doit être un nombre.`);
      if (def.min !== undefined) n = n.refine((v) => v >= def.min!, `${label} : minimum ${def.min}.`);
      if (def.max !== undefined) n = n.refine((v) => v <= def.max!, `${label} : maximum ${def.max}.`);
      return n;
    }
    case "list":
      return z
        .array(shortText(label, { min: 1, max: 120 }))
        .max(100, `${label} : 100 éléments maximum.`)
        .optional();
    case "academy-course":
      return shortText(label, { min: def.required ? 1 : 0, max: 300, required: !!def.required });
    default:
      return null;
  }
}

/** Message d'erreur d'un champ, ou null. Les champs facultatifs vides sont toujours valides. */
export function fieldError(def: FieldDef, value: FieldValue): string | null {
  if (def.readOnly) return null;
  const schema = fieldSchema(def);
  if (!schema) return null;
  if (!def.required && (value === undefined || value === null || value === "")) return null;
  const res = validate(schema, value ?? "");
  return res.ok ? null : Object.values(res.errors)[0] || "Valeur invalide.";
}

export interface ConfigIssue {
  sectionId?: string;
  label: string;
  message: string;
}

/** Tous les problèmes de la configuration : champs du schéma (sections + collections) puis règles globales. */
export function configIssues(config: unknown, sections: SectionDef[]): ConfigIssue[] {
  const issues: ConfigIssue[] = [];
  for (const section of sections) {
    const groups = [...(section.groups ?? []), ...(section.tabs ?? []).flatMap((t) => t.groups)];
    for (const group of groups) {
      for (const def of group.fields ?? []) {
        if (def.apply) continue; // champ recopié ailleurs : validé à sa destination
        const err = fieldError(def, getAt(config, def.path));
        if (err) issues.push({ sectionId: section.id, label: def.label, message: err });
      }
      if (group.collection) {
        const items = getAt(config, group.collection.path);
        (Array.isArray(items) ? items : []).forEach((item, i) => {
          for (const def of group.collection!.fields) {
            const err = fieldError(def, getAt(item, def.path));
            if (err)
              issues.push({
                sectionId: section.id,
                label: `${group.collection!.itemName} n° ${i + 1} — ${def.label}`,
                message: err,
              });
          }
        });
      }
    }
  }
  const global = validate(siteConfigSchema, config);
  if (!global.ok) {
    for (const [path, message] of Object.entries(global.errors)) {
      const root = path.split(".")[0];
      const section = sections.find((s) => s.roots.some((r) => r.split(".")[0] === root));
      issues.push({ sectionId: section?.id, label: path, message });
    }
  }
  return issues;
}
