/** Prestataires : certification. */
import { providerVerifySchema } from "../../../../contract/domains/admin";
import { audit, commit } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { ADMIN, parse, pathId, withSeed } from "./shared";

export const providerRoutes: MockRoute[] = [
  /* ---------------- Prestataires ---------------- */
  {
    method: "PUT",
    path: "/api/admin/providers/:id/verify",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const id = pathId(ctx, "id");
      const provider = id ? ctx.db.providers.find((p) => p.id === id) : undefined;
      if (!provider) return fail(404, "Prestataire introuvable.");
      const parsed = parse(providerVerifySchema, ctx.body);
      if ("error" in parsed) return parsed.error;
      provider.verified = parsed.data.verified;
      audit(
        ctx.user!.id,
        parsed.data.verified ? "PROVIDER_VERIFIED" : "PROVIDER_UNVERIFIED",
        provider.userId || provider.id,
        provider.fullName,
      );
      commit();
      return ok({ provider });
    }),
  },
];
