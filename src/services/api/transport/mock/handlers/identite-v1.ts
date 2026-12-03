/**
 * Faux serveur — Identité, routes v1 : « Mon compte » (PATCH /api/v1/identite/comptes/moi).
 * Même schéma que le formulaire (accountUpdateSchema) → 400 + fieldErrors ; le compte modifié est toujours celui
 * de la session ; e-mail déjà pris par un autre compte → 409. Lecture seule (« Voir comme ») : 403 par le routeur.
 */
import {
  ACCOUNT_EMAIL_TAKEN,
  accountUpdateSchema,
  type AccountUpdateInput,
} from "../../../contract/domains/identite-v1";
import { validate } from "@/shared/validation";
import { audit, commit } from "../db";
import { fail, ok, type MockRoute } from "../router";
import { isObject, toAccount } from "./shared";

const FIELDS = ["fullName", "email", "region"] as const satisfies readonly (keyof AccountUpdateInput)[];

export const identiteV1Routes: MockRoute[] = [
  {
    method: "PATCH",
    path: "/api/v1/identite/comptes/moi",
    auth: "user",
    handler: (ctx) => {
      const body = isObject(ctx.body) ? ctx.body : {};
      const checked = validate(accountUpdateSchema, Object.fromEntries(FIELDS.map((k) => [k, body[k]])));
      if (!checked.ok) {
        return fail(400, Object.values(checked.errors)[0] || "Requête invalide.", { fieldErrors: checked.errors });
      }
      const user = ctx.user!;
      const { fullName, email, region } = checked.data;
      if (email && ctx.db.users.some((u) => u.id !== user.id && u.email?.toLowerCase() === email)) {
        return fail(409, ACCOUNT_EMAIL_TAKEN, { fieldErrors: { email: ACCOUNT_EMAIL_TAKEN } });
      }
      const changed = FIELDS.filter((k) => checked.data[k] !== undefined && checked.data[k] !== user[k]);
      if (fullName !== undefined) user.fullName = fullName;
      if (email !== undefined) user.email = email;
      if (region !== undefined) user.region = region;
      if (changed.length) {
        audit(user.id, "USER_UPDATED", user.id, changed.join(","));
        commit();
      }
      return ok({ user: toAccount(user) });
    },
  },
];
