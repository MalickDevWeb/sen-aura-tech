/** Faux serveur — PAIEMENTS : outils HTTP communs (validation, clé d'idempotence, droits). */
import { validate } from "@/shared/validation";
import type { z } from "zod";
import { fail, type MockContext, type MockResponse } from "../../router";

/** Validation partagée → 400 { error, fieldErrors } (premier message en `error`). */
export function check<S extends z.ZodTypeAny>(
  schema: S,
  values: unknown,
): { data: z.output<S> } | { error: MockResponse } {
  const res = validate(schema, values);
  if (res.ok) return { data: res.data };
  const first = Object.values(res.errors)[0] || "Données invalides.";
  return { error: fail(400, first, { fieldErrors: res.errors }) };
}

/** Routes qui exigent l'en-tête Idempotency-Key (initier, confirmer, rembourser, traiter un reversement). */
export function missingIdempotencyKey(ctx: MockContext): MockResponse | null {
  const key = ctx.headers["idempotency-key"] || "";
  return key.length >= 8 && key.length <= 128
    ? null
    : fail(400, "En-tête Idempotency-Key obligatoire (8 à 128 caractères).");
}

export const isAdmin = (ctx: MockContext) => ctx.session?.role === "ADMIN";

export const nowIso = () => new Date().toISOString();
