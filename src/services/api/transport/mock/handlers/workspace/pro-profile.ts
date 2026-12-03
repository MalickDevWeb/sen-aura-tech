/** Prestataire pro : fiche, compétences, zones. */
import { proProfileUpdateSchema } from "../../../../contract/domains/workspace";
import { audit, commit } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import {
  PRO,
  applyProfile,
  guardActivePro,
  isAdmin,
  parseBody,
  providerOfUser,
  providersOf,
  toProfileDTO,
  upsertProfile,
  withSeed,
} from "./shared";

export const proProfileRoutes: MockRoute[] = [
  /* ---------- Fiche ---------- */
  {
    method: "GET",
    path: "/api/pro/profile",
    auth: PRO,
    handler: withSeed((ctx) => ok({ profile: toProfileDTO(ctx.db, ctx.user!) })),
  },
  {
    method: "POST",
    path: "/api/pro/profile",
    auth: PRO,
    handler: withSeed((ctx) => guardActivePro(ctx) ?? upsertProfile(ctx.db, ctx.user!, ctx.body)),
  },
  {
    method: "PUT",
    path: "/api/pro/profile",
    auth: PRO,
    handler: withSeed((ctx) => {
      const denied = guardActivePro(ctx);
      if (denied) return denied;
      const existing = providerOfUser(ctx.db, ctx.user!.id);
      if (!existing) return fail(404, "Aucune fiche prestataire enregistrée : complétez d'abord votre fiche.");
      const parsed = parseBody(proProfileUpdateSchema, ctx.body);
      if ("res" in parsed) return parsed.res;
      applyProfile(existing, parsed.data);
      audit(ctx.user!.id, "PRO_PROFILE_UPDATE", existing.id);
      commit();
      return ok({ profile: toProfileDTO(ctx.db, ctx.user!) });
    }),
  },
  {
    method: "POST",
    path: "/api/db/providers/sync",
    auth: PRO,
    handler: withSeed((ctx) => {
      const denied = guardActivePro(ctx);
      if (denied) return denied;
      const provider = ctx.body?.provider;
      if (!provider || typeof provider !== "object") return fail(400, "Fiche prestataire manquante (`provider`).");
      const targetId = typeof provider.id === "string" ? provider.id : "";
      if (isAdmin(ctx) && targetId) {
        const target = providersOf(ctx.db).find((p) => p.id === targetId);
        if (!target) return fail(404, "Fiche prestataire introuvable.");
        const parsed = parseBody(proProfileUpdateSchema, provider);
        if ("res" in parsed) return parsed.res;
        applyProfile(target, parsed.data);
        audit(ctx.user!.id, "PRO_PROFILE_SYNC_ADMIN", target.id);
        commit();
        const owner = target.userId ? ctx.db.users.find((u) => u.id === target.userId) : undefined;
        return ok({ provider: owner ? toProfileDTO(ctx.db, owner) : target });
      }
      const own = providerOfUser(ctx.db, ctx.user!.id);
      if (targetId && targetId !== own?.id && targetId !== ctx.user!.id)
        return fail(403, "Vous ne pouvez synchroniser que votre propre fiche.");
      const res = upsertProfile(ctx.db, ctx.user!, provider);
      return res.body?.success ? { status: res.status, body: { success: true, provider: res.body.profile } } : res;
    }),
  },
];
