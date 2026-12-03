/** Sécurité et pare-feu : IP surveillées, déblocage, réglages. */
import { securitySettingsSchema, unblockIpSchema } from "../../../../contract/domains/admin";
import { audit, commit } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { ADMIN, ensureAdminSeed, parse, withSeed } from "./shared";

export const securityRoutes: MockRoute[] = [
  /* ---------------- Sécurité & pare-feu ---------------- */
  {
    method: "GET",
    path: "/api/admin/security/settings",
    auth: ADMIN,
    handler: withSeed((ctx) => ok({ settings: ensureAdminSeed(ctx.db).security })),
  },
  {
    method: "POST",
    path: "/api/admin/security/settings",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const parsed = parse(securitySettingsSchema, ctx.body);
      if ("error" in parsed) return parsed.error;
      const store = ensureAdminSeed(ctx.db);
      store.security = { maxAttempts: parsed.data.maxAttempts, lockDurationMinutes: parsed.data.lockDurationMinutes };
      audit(
        ctx.user!.id,
        "SECURITY_SETTINGS_UPDATED",
        undefined,
        `${store.security.maxAttempts} essais / ${store.security.lockDurationMinutes} min`,
      );
      commit();
      return ok({ settings: store.security });
    }),
  },
  {
    method: "GET",
    path: "/api/admin/security/blocked-ips",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const now = Date.now();
      const blockedIps = ensureAdminSeed(ctx.db).blockedIps.filter(
        (b) => !b.unlocksAt || Date.parse(b.unlocksAt) > now,
      );
      return ok({ blockedIps });
    }),
  },
  {
    method: "POST",
    path: "/api/admin/security/unblock",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const parsed = parse(unblockIpSchema, ctx.body);
      if ("error" in parsed) return parsed.error;
      const store = ensureAdminSeed(ctx.db);
      const before = store.blockedIps.length;
      store.blockedIps = store.blockedIps.filter((b) => b.ipAddress !== parsed.data.ip);
      if (store.blockedIps.length === before) return fail(404, "Cette adresse n'est pas dans la liste.");
      audit(ctx.user!.id, "IP_UNBLOCKED", undefined, parsed.data.ip);
      commit();
      return ok();
    }),
  },
];
